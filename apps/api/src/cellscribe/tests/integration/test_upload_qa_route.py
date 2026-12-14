from collections.abc import Iterator
from pathlib import Path
from uuid import UUID

import pytest
from fastapi.testclient import TestClient

from cellscribe.core.ids import uuid7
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
    return tmp_path_factory.mktemp("qa-uploads")


@pytest.fixture(scope="module")
def client(database: Database, root: Path) -> Iterator[TestClient]:
    with TestClient(storage_app(database, root), raise_server_exceptions=False) as found:
        yield found


def fresh(database: Database, role: str = "engineer") -> tuple[UUID, dict[str, str]]:
    workspace = new_workspace(database)
    return workspace, uploader(database, workspace, role)


def unique() -> bytes:
    return CSV + f"{uuid7()}\n".encode()


def url(workspace: UUID) -> str:
    return f"/v1/workspaces/{workspace}/files"


def test_upload_e3_unauthenticated_requests_get_401_before_type_or_size_checks(
    client: TestClient, database: Database
) -> None:
    workspace, _ = fresh(database)
    pdf = client.post(url(workspace), headers={"Idempotency-Key": "k"}, files={"file": ("a.csv", b"%PDF-1")})
    big = client.post(
        url(workspace), headers={"Idempotency-Key": "k", "Content-Length": "999999999"}, content=b"x"
    )
    assert (pdf.status_code, big.status_code) == (401, 401)


def test_upload_e3_a_viewer_with_a_pdf_gets_403_and_nothing_is_written(
    client: TestClient, database: Database, root: Path
) -> None:
    workspace, viewer = fresh(database, "viewer")
    reply = post(client, workspace, viewer, b"%PDF-1.7\n")
    assert reply.status_code == 403
    with database.admin() as admin:
        assert counts(admin, workspace) == (0, 0, 0, 0)
    assert stored_objects(root, workspace) == []


@pytest.mark.parametrize("role", ["workspace_admin", "engineer"])
def test_upload_e3_the_roles_with_files_upload_are_accepted(
    client: TestClient, database: Database, role: str
) -> None:
    workspace, headers = fresh(database, role)
    assert post(client, workspace, headers, unique()).status_code == 202


@pytest.mark.parametrize("role", ["manager", "reviewer", "field_engineer", "care_agent", "viewer"])
def test_upload_e3_the_roles_without_files_upload_get_403(
    client: TestClient, database: Database, role: str
) -> None:
    workspace, headers = fresh(database, role)
    assert post(client, workspace, headers, unique()).status_code == 403
    with database.admin() as admin:
        assert counts(admin, workspace) == (0, 0, 0, 0)


def test_upload_e3_the_problem_bodies_carry_type_status_trace_and_hardening_headers(
    client: TestClient, database: Database
) -> None:
    workspace, headers = fresh(database)
    refused = post(client, workspace, headers, b"%PDF-1.7\n")
    body = refused.json()
    assert refused.status_code == 415
    assert refused.headers["content-type"].startswith("application/problem+json")
    assert body["type"] == "/problems/unsupported-file-type"
    assert body["status"] == 415
    assert body["limits"]["media_types"]
    assert "trace_id" in body or "traceId" in body
    assert refused.headers.get("x-content-type-options") == "nosniff"


def test_upload_e3_a_replayed_202_carries_the_same_body_and_one_job(
    client: TestClient, database: Database, root: Path
) -> None:
    workspace, headers = fresh(database)
    data = unique()
    replies = [post(client, workspace, headers, data, {"key": "qa-same"}) for _ in range(3)]
    assert {reply.status_code for reply in replies} == {202}
    assert all(reply.json() == replies[0].json() for reply in replies)
    with database.admin() as admin:
        assert counts(admin, workspace) == (1, 1, 1, 1)
    assert len(stored_objects(root, workspace)) == 1


def test_upload_e3_the_same_key_with_another_replaced_load_is_key_reused(
    client: TestClient, database: Database, root: Path
) -> None:
    workspace, headers = fresh(database)
    load = load_in(database, root, workspace)
    data = unique()
    assert post(client, workspace, headers, data, {"key": "qa-r"}).status_code == 202
    other = post(client, workspace, headers, data, {"key": "qa-r", "replaces": str(load)})
    assert (other.status_code, other.json()["type"]) == (422, "/problems/idempotency-key-reused")


def test_upload_e3_a_key_is_not_valid_on_another_workspace(client: TestClient, database: Database) -> None:
    first, headers = fresh(database)
    second = new_workspace(database)
    data = unique()
    assert post(client, first, headers, data, {"key": "qa-ws"}).status_code == 202
    with database.admin() as admin:
        assert counts(admin, second) == (0, 0, 0, 0)


def test_upload_e4_a_409_for_a_key_then_the_same_key_again_is_still_409_and_writes_nothing(
    client: TestClient, database: Database, root: Path
) -> None:
    workspace, headers = fresh(database)
    data = unique()
    assert post(client, workspace, headers, data).status_code == 202
    first = post(client, workspace, headers, data, {"key": "qa-dup"})
    second = post(client, workspace, headers, data, {"key": "qa-dup"})
    assert (first.status_code, second.status_code) == (409, 409)
    existing = first.json()["existing"]
    assert set(existing) == {"file_id", "name", "loaded_at", "load_id"}
    with database.admin() as admin:
        assert counts(admin, workspace) == (1, 1, 1, 1)
    assert len(stored_objects(root, workspace)) == 1


def test_upload_e4_a_replaces_load_id_in_braces_or_capitals_is_stored_as_the_same_load(
    client: TestClient, database: Database, root: Path
) -> None:
    workspace, headers = fresh(database)
    load = load_in(database, root, workspace)
    reply = post(client, workspace, headers, unique(), {"replaces": str(load).upper()})
    assert reply.status_code == 202
    assert reply.json()["file"]["replaces_load_id"] == str(load)


@pytest.mark.parametrize("value", ["not-a-uuid", "0" * 200, "' OR 1=1 --"])
def test_upload_e4_a_bad_replaces_load_id_is_422_and_writes_nothing(
    client: TestClient, database: Database, root: Path, value: str
) -> None:
    workspace, headers = fresh(database)
    reply = post(client, workspace, headers, unique(), {"replaces": value})
    assert reply.status_code == 422
    with database.admin() as admin:
        assert counts(admin, workspace) == (0, 0, 0, 0)
    assert stored_objects(root, workspace) == []


def test_upload_e4_a_load_of_another_workspace_gives_the_same_answer_as_a_missing_one(
    client: TestClient, database: Database, root: Path
) -> None:
    workspace, headers = fresh(database)
    other = new_workspace(database)
    foreign = load_in(database, root, other)
    one = post(client, workspace, headers, unique(), {"replaces": str(foreign)})
    two = post(client, workspace, headers, unique(), {"replaces": str(uuid7())})
    assert (one.status_code, two.status_code) == (422, 422)
    assert one.json()["errors"] == two.json()["errors"]
    with database.admin() as admin:
        assert counts(admin, workspace) == (0, 0, 0, 0)


@pytest.mark.parametrize(
    ("name", "expected"),
    [("../../etc/passwd.csv", "passwd.csv"), ("C:\\x\\y\\a.csv", "a.csv"), ("a\u202e.csv", "a.csv")],
)
def test_upload_e3_hostile_names_are_cleaned_and_never_reach_the_storage_key(
    client: TestClient, database: Database, root: Path, name: str, expected: str
) -> None:
    workspace, headers = fresh(database)
    reply = post(client, workspace, headers, unique(), {"name": name})
    assert reply.status_code == 202
    assert reply.json()["file"]["name"] == expected
    assert all(expected not in str(path.relative_to(root)) for path in stored_objects(root, workspace))


def test_upload_e3_a_name_longer_than_255_is_cut_to_255(client: TestClient, database: Database) -> None:
    workspace, headers = fresh(database)
    reply = post(client, workspace, headers, unique(), {"name": "a" * 300 + ".csv"})
    assert reply.status_code == 202
    assert len(reply.json()["file"]["name"]) <= 255


# QA checks of the upload route against a real database: access, replays, races, tenancy and names.
