from collections.abc import Iterator
from pathlib import Path
from typing import Any
from uuid import UUID, uuid4

import httpx2
import pytest
from fastapi.testclient import TestClient

from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.settings_tools import (
    HEADER,
    add_map,
    base,
    good_rows,
    park_jobs,
    put_file,
    seed_catalogue,
    settings_app,
)
from cellscribe.tests.integration.sources_tools import Space, audit_actions, new_space

pytestmark = pytest.mark.integration


@pytest.fixture(scope="module")
def root(tmp_path_factory: pytest.TempPathFactory) -> Path:
    return tmp_path_factory.mktemp("maps")


@pytest.fixture(autouse=True)
def parked(database: Database) -> Iterator[None]:
    yield
    park_jobs(database)


@pytest.fixture(scope="module")
def client(database: Database, root: Path) -> Iterator[TestClient]:
    with TestClient(settings_app(database, root), raise_server_exceptions=False) as found:
        yield found


def mapped_space(database: Database, root: Path, state: str = "loaded") -> Space:
    space = new_space(database)
    data = ("\n".join([HEADER, *good_rows()]) + "\n").encode()
    with database.admin() as admin:
        seed_catalogue(admin, space.workspace)
        add_map(admin, space, space.mailbox_source)
        put_file(admin, root, space, space.mailbox_source, data)
        admin.execute("UPDATE intake.file SET state = %s WHERE workspace_id = %s", (state, space.workspace))
    return space


def url(space: Space) -> str:
    return f"{base(space)}/sources/{space.mailbox_source}/column-map"


def save(
    client: TestClient, space: Space, columns: list[dict[str, Any]], version: str | None = '"1"'
) -> httpx2.Response:
    headers = {**space.admin, "Idempotency-Key": str(uuid4())}
    if version is not None:
        headers["If-Match"] = version
    return client.patch(url(space), json={"columns": columns}, headers=headers)


def column(header: str, kind: str, slot: int | None = None) -> dict[str, Any]:
    return {"header": header, "target": {"kind": kind, "slot": slot}}


def test_the_map_is_read_against_the_last_file_with_its_etag_and_actions(
    client: TestClient, database: Database, root: Path
) -> None:
    space = mapped_space(database, root)
    answer = client.get(url(space), headers=space.admin)
    body = answer.json()
    assert (answer.status_code, answer.headers["ETag"], body["version"]) == (200, '"1"', 1)
    assert body["vendor_pack"] == {"code": "huawei_nr_daily", "label": "Huawei NR daily"}
    assert (body["saved_at"], body["saved_by"]) == (None, None)
    assert body["last_file"]["state"] == "loaded"
    assert [(c["header"], c["state"], c["example"]) for c in body["columns"]][:3] == [
        ("Date", "mapped", good_rows()[0].split(",")[0]),
        ("Cell Name", "mapped", "NR-1"),
        ("Call Drops", "mapped", "3"),
    ]
    assert (body["allowed_actions"], body["withheld_actions"]) == (["save", "test"], [])


def test_load_again_is_offered_only_when_the_last_file_failed(
    client: TestClient, database: Database, root: Path
) -> None:
    space = mapped_space(database, root, "failed")
    with database.admin() as admin:
        admin.execute(
            "UPDATE intake.file SET failure_code = 'format_not_recognised' WHERE workspace_id = %s",
            (space.workspace,),
        )
    body = client.get(url(space), headers=space.admin).json()
    assert (body["last_file"]["state"], body["allowed_actions"]) == ("failed", ["save", "test", "load_again"])


def test_an_engineer_reads_every_action_withheld_and_cannot_save(
    client: TestClient, database: Database, root: Path
) -> None:
    space = mapped_space(database, root)
    body = client.get(url(space), headers=space.engineer).json()
    assert body["allowed_actions"] == []
    assert {w["code"] for w in body["withheld_actions"]} == {"missing_capability"}
    headers = {**space.engineer, "Idempotency-Key": "k", "If-Match": '"1"'}
    assert (
        client.patch(url(space), json={"columns": [column("Date", "date")]}, headers=headers).status_code
        == 403
    )


def test_another_workspace_and_a_missing_map_are_404(
    client: TestClient, database: Database, root: Path
) -> None:
    space, other = mapped_space(database, root), mapped_space(database, root)
    assert (
        client.get(
            url(space).replace(str(space.workspace), str(other.workspace)), headers=other.admin
        ).status_code
        == 404
    )
    assert (
        client.get(f"{base(other)}/sources/{UUID(int=5)}/column-map", headers=other.admin).status_code == 404
    )
    bare = new_space(database)
    assert client.get(url(bare), headers=bare.admin).status_code == 404


def test_a_save_without_if_match_is_428_and_with_a_stale_one_412(
    client: TestClient, database: Database, root: Path
) -> None:
    space = mapped_space(database, root)
    body = [column("Date", "date"), column("Cell Name", "cell"), column("Call Drops", "kpi_value", 1)]
    assert save(client, space, body, None).status_code == 428
    stale = save(client, space, body, '"4"')
    assert (stale.status_code, stale.json()["type"]) == (412, "/problems/content-changed")


def test_j8_rules_answer_422_with_a_pointer_per_row_and_save_nothing(
    client: TestClient, database: Database, root: Path
) -> None:
    space = mapped_space(database, root)
    columns = [
        column("Date", "date"),
        column("Day", "date"),
        column("Call Drops", "kpi_numerator", 1),
        column("Call Rate", "kpi_value", 77),
        column("Call Rate", "ignored"),
    ]
    answer = save(client, space, columns)
    pointers = [e["pointer"] for e in answer.json()["errors"]]
    assert answer.status_code == 422
    assert pointers == ["/columns", "/columns/2/target", "/columns/3/target", "/columns/4/target"]
    with database.admin() as admin:
        count = admin.execute(
            "SELECT count(*) FROM kpi.column_map WHERE workspace_id = %s", (space.workspace,)
        )
        assert count.fetchone() == (1,)


def test_a_valid_map_is_saved_as_a_new_version_and_audited_and_a_replay_saves_once(
    client: TestClient, database: Database, root: Path
) -> None:
    space = mapped_space(database, root)
    columns = [
        column("Date", "date"),
        column("Cell Name", "cell"),
        column("Cell Availability (%)", "kpi_value", 2),
        column("Extra", "ignored"),
    ]
    headers = {**space.admin, "Idempotency-Key": "once", "If-Match": '"1"'}
    first = client.patch(url(space), json={"columns": columns}, headers=headers)
    again = client.patch(url(space), json={"columns": columns}, headers=headers)
    body = first.json()
    assert (first.status_code, first.headers["ETag"], body["version"]) == (200, '"2"', 2)
    assert (body["saved_by"]["id"], body["last_file"]["name"]) == (str(space.admin_id), "KPI_NR.csv")
    assert again.json() == body
    shown = {c["header"]: c["state"] for c in body["columns"]}
    assert (shown["Call Drops"], shown["Date"]) == ("not_mapped", "mapped")
    with database.admin() as admin:
        versions = admin.execute(
            "SELECT version FROM kpi.column_map WHERE workspace_id = %s ORDER BY version", (space.workspace,)
        ).fetchall()
        assert versions == [(1,), (2,)]
        assert audit_actions(admin, space.workspace).count("column_map.saved") == 1


# Database tests for the column map routes: the read, capabilities, workspaces, conflicts and J8's rules.
