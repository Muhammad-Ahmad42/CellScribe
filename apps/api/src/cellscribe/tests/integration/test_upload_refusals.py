from collections.abc import Iterator
from pathlib import Path
from uuid import UUID

import pytest
from fastapi.testclient import TestClient

from cellscribe.core.ids import uuid7
from cellscribe.modules.intake.upload import problems
from cellscribe.tests.intake_files import MACRO_TYPES, workbook
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.job_tools import new_workspace
from cellscribe.tests.integration.upload_tools import (
    CSV,
    counts,
    load_in,
    post,
    storage_app,
    stored_objects,
    uploader,
)

pytestmark = pytest.mark.integration


@pytest.fixture(scope="module")
def root(tmp_path_factory: pytest.TempPathFactory) -> Path:
    return tmp_path_factory.mktemp("uploads")


@pytest.fixture(scope="module")
def client(database: Database, root: Path) -> Iterator[TestClient]:
    with TestClient(storage_app(database, root), raise_server_exceptions=False) as found:
        yield found


def fresh(database: Database, role: str = "engineer") -> tuple[UUID, dict[str, str]]:
    workspace = new_workspace(database)
    return workspace, uploader(database, workspace, role)


def unique_csv() -> bytes:
    return CSV + f"{uuid7()}\n".encode()


@pytest.mark.parametrize(
    ("data", "name"),
    [
        (b"%PDF-1.7\n%binary", "a.csv"),
        (b"\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1" + bytes(504), "old.xlsx"),
        (workbook({"xl/vbaProject.bin": b"\x00"}), "macro.xlsm"),
        (workbook(types=MACRO_TYPES), "macro.xlsx"),
        (b"\x89PNG\r\n\x1a\n" + bytes(40), "picture.csv"),
        (b"", "empty.csv"),
    ],
    ids=["pdf", "ole2", "xlsm", "macro-type", "image-named-csv", "empty"],
)
def test_a_type_that_is_not_csv_or_xlsx_is_415_and_nothing_is_kept(
    client: TestClient, database: Database, root: Path, data: bytes, name: str
) -> None:
    workspace, headers = fresh(database)
    reply = post(client, workspace, headers, data, {"name": name})
    assert (reply.status_code, reply.json()["type"]) == (415, "/problems/unsupported-file-type")
    assert reply.json()["limits"] == problems.LIMITS
    assert reply.json()["detail"] == "Use a CSV or XLSX file."
    with database.admin() as admin:
        assert counts(admin, workspace) == (0, 0, 0, 0)
    assert stored_objects(root, workspace) == []


def test_utf_16_with_a_bom_and_a_workbook_named_csv_are_accepted(
    client: TestClient, database: Database
) -> None:
    workspace, headers = fresh(database)
    wide = b"\xff\xfe" + f"date,cell\n{uuid7()},LON\n".encode("utf-16-le")
    assert post(client, workspace, headers, wide).status_code == 202
    sheet = post(client, workspace, headers, workbook({"xl/extra.xml": uuid7().bytes}), {"name": "x.csv"})
    assert sheet.status_code == 202
    with database.admin() as admin:
        types = admin.execute(
            "SELECT media_type FROM intake.file WHERE workspace_id = %s ORDER BY received_at", (workspace,)
        ).fetchall()
    assert [row[0] for row in types] == [
        "text/csv",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ]


@pytest.mark.parametrize(
    ("raw", "clean"),
    [
        ("KPI\u202etxt.csv", "KPItxt.csv"),
        ("../../etc/passwd.csv", "passwd.csv"),
        ("C:\\data\\exports\\KPI.csv", "KPI.csv"),
        ("a\u200bb\u0085c.csv", "abc.csv"),
        ("é.csv", "é.csv"),
    ],
)
def test_names_are_reduced_to_a_clean_base_name(
    client: TestClient, database: Database, raw: str, clean: str
) -> None:
    workspace, headers = fresh(database)
    reply = post(client, workspace, headers, unique_csv(), {"name": raw})
    assert (reply.status_code, reply.json()["file"]["name"]) == (202, clean)


def test_a_name_that_cleans_to_nothing_is_a_validation_problem(
    client: TestClient, database: Database, root: Path
) -> None:
    workspace, headers = fresh(database)
    reply = post(client, workspace, headers, unique_csv(), {"name": "\u202e\u200b"})
    assert reply.status_code == 422
    assert reply.json()["errors"][0]["pointer"] == "/file"
    with database.admin() as admin:
        assert counts(admin, workspace) == (0, 0, 0, 0)
    assert stored_objects(root, workspace) == []


def test_replaces_load_id_is_stored_and_must_be_this_workspaces_load(
    client: TestClient, database: Database, root: Path
) -> None:
    workspace, headers = fresh(database)
    other, _ = fresh(database)
    mine, theirs = load_in(database, root, workspace), load_in(database, root, other)
    ok = post(client, workspace, headers, unique_csv(), {"replaces": str(mine)})
    assert (ok.status_code, ok.json()["file"]["replaces_load_id"]) == (202, str(mine))
    with database.admin() as admin:
        action = admin.execute(
            "SELECT detail FROM audit.event WHERE workspace_id = %s AND action = 'file.uploaded'",
            (workspace,),
        ).fetchone()
        before = counts(admin, workspace)
    assert action is not None
    assert str(mine) in str(action[0])
    for bad in (str(theirs), str(uuid7()), "not-a-uuid"):
        reply = post(client, workspace, headers, unique_csv(), {"replaces": bad})
        assert (reply.status_code, reply.json()["errors"][0]["pointer"]) == (422, "/replaces_load_id")
    with database.admin() as admin:
        assert counts(admin, workspace) == before
    assert len(stored_objects(root, workspace)) == 2


def test_a_declared_or_counted_size_over_the_limit_is_413_and_nothing_is_kept(
    client: TestClient, database: Database, root: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    workspace, headers = fresh(database)
    monkeypatch.setattr(problems, "MAX_FILE_BYTES", 2_000)
    big = post(client, workspace, headers, b"a,b\n" + b"1,2\n" * 1_000)
    assert (big.status_code, big.json()["type"]) == (413, "/problems/file-too-large")
    assert big.json()["limits"]["max_bytes"] == 50_000_000
    declared = client.post(
        f"/v1/workspaces/{workspace}/files",
        headers={**headers, "Idempotency-Key": "k", "Content-Length": "999999999"},
        content=b"x",
    )
    assert declared.status_code == 413
    with database.admin() as admin:
        assert counts(admin, workspace) == (0, 0, 0, 0)
    assert stored_objects(root, workspace) == []


def test_a_member_without_files_upload_is_refused_and_a_missing_key_is_422(
    client: TestClient, database: Database
) -> None:
    workspace, viewer = fresh(database, "viewer")
    assert post(client, workspace, viewer, unique_csv()).status_code == 403
    _, headers = fresh(database)
    url = f"/v1/workspaces/{workspace}/files"
    assert client.post(url, headers=headers, files={"file": ("a.csv", CSV)}).status_code == 404
    mine, engineer = fresh(database)
    missing = client.post(f"/v1/workspaces/{mine}/files", headers=engineer, files={"file": ("a.csv", CSV)})
    assert missing.status_code == 422


# The upload route's refusals against a real database: types, names, replaced loads, sizes and access.
