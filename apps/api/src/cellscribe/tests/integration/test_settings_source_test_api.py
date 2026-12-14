from collections.abc import Iterator
from pathlib import Path
from typing import Any

import httpx2
import pytest
from fastapi.testclient import TestClient

from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.settings_tools import (
    add_map,
    base,
    csv_body,
    day,
    good_rows,
    park_jobs,
    put_file,
    run_jobs,
    seed_catalogue,
    settings_app,
    source_version,
    writes,
)
from cellscribe.tests.integration.sources_tools import Space, audit_actions, new_space

pytestmark = pytest.mark.integration


@pytest.fixture(scope="module")
def root(tmp_path_factory: pytest.TempPathFactory) -> Path:
    return tmp_path_factory.mktemp("source-tests")


@pytest.fixture(autouse=True)
def parked(database: Database) -> Iterator[None]:
    yield
    park_jobs(database)


@pytest.fixture(scope="module")
def client(database: Database, root: Path) -> Iterator[TestClient]:
    with TestClient(settings_app(database, root), raise_server_exceptions=False) as found:
        yield found


def ready(database: Database, root: Path, rows: tuple[str, ...] | None = None) -> Space:
    space = new_space(database)
    with database.admin() as admin:
        seed_catalogue(admin, space.workspace)
        add_map(admin, space, space.mailbox_source)
        put_file(admin, root, space, space.mailbox_source, csv_body(*(rows or good_rows())))
    return space


def start(client: TestClient, space: Space, body: dict[str, Any] | None, key: str) -> httpx2.Response:
    headers = {**space.admin, "Idempotency-Key": key}
    return client.post(f"{base(space)}/sources/{space.mailbox_source}/test", json=body, headers=headers)


def read(client: TestClient, space: Space, test: str) -> dict[str, Any]:
    url = f"{base(space)}/sources/{space.mailbox_source}/tests/{test}"
    found: dict[str, Any] = client.get(url, headers=space.engineer).json()
    return found


def test_a_test_is_accepted_runs_and_writes_nothing_to_kpi_or_net_or_the_etag(
    client: TestClient, database: Database, root: Path
) -> None:
    space = ready(database, root)
    version = source_version(client, space, space.mailbox_source)
    with database.admin() as admin:
        before = writes(admin, space.workspace)
    accepted = start(client, space, None, "run-1")
    body = accepted.json()
    assert (accepted.status_code, body["test"]["state"], body["test"]["step"]) == (
        202,
        "running",
        "checking_file",
    )
    assert (body["test"]["draft"], body["test"]["file_name"]) == (False, "KPI_NR.csv")
    assert body["job"]["id"].isdigit()
    assert run_jobs(database, root, space.workspace) == 1
    done = read(client, space, body["test"]["id"])
    assert (done["state"], done["step"], done["rows_read"], done["rows_rejected"]) == ("passed", None, 2, 0)
    assert (done["columns_found"], done["columns_mapped"], done["reason"]) == (6, 6, None)
    assert done["days"] == {"first": day(), "last": day()}
    with database.admin() as admin:
        assert writes(admin, space.workspace) == before
        assert "source.tested" in audit_actions(admin, space.workspace)
        stored = admin.execute(
            "SELECT last_test ->> 'id', version FROM intake.source WHERE id = %s", (space.mailbox_source,)
        ).fetchone()
    assert stored == (body["test"]["id"], version)
    assert source_version(client, space, space.mailbox_source) == version


def test_a_second_test_while_one_runs_is_409_and_a_replay_returns_the_same_test(
    client: TestClient, database: Database, root: Path
) -> None:
    space = ready(database, root)
    first = start(client, space, None, "same")
    replay = start(client, space, None, "same")
    assert replay.json() == first.json()
    busy = start(client, space, None, "other")
    assert (busy.status_code, busy.json()["type"]) == (409, "/problems/test-running")
    run_jobs(database, root, space.workspace)
    assert start(client, space, None, "after").status_code == 202


def test_the_rows_a_test_rejects_are_listed_in_row_order_and_paged(
    client: TestClient, database: Database, root: Path
) -> None:
    rows = (*good_rows(), "not-a-date,NR-3,1,2,99,z", f"{day()},NR-1,1,2,99,z", f"{day()},,1,2,99,z")
    space = ready(database, root, rows)
    test = start(client, space, None, "rej").json()["test"]["id"]
    run_jobs(database, root, space.workspace)
    done = read(client, space, test)
    assert (done["state"], done["rows_read"], done["rows_rejected"]) == ("problems", 5, 3)
    url = f"{base(space)}/sources/{space.mailbox_source}/tests/{test}/rejects"
    first = client.get(f"{url}?limit=2", headers=space.engineer).json()
    assert (first["total"], first["file_name"]) == (3, "KPI_NR.csv")
    assert [(r["row"], r["reason"]["code"]) for r in first["data"]] == [(4, "bad_date"), (5, "repeated_row")]
    assert first["data"][0]["reason"]["text"] == "The date can't be read"
    rest = client.get(f"{url}?limit=2&cursor={first['next_cursor']}", headers=space.engineer).json()
    assert ([r["row"] for r in rest["data"]], rest["next_cursor"]) == ([6], None)


def test_a_draft_map_is_tested_without_touching_the_saved_result(
    client: TestClient, database: Database, root: Path
) -> None:
    space = ready(database, root)
    bad = [{"header": "Date", "target": {"kind": "date", "slot": None}}]
    test = start(client, space, {"columns": bad}, "draft").json()["test"]
    assert test["draft"] is True
    run_jobs(database, root, space.workspace)
    done = read(client, space, test["id"])
    assert (done["state"], done["reason"]["code"]) == ("failed", "no_cell_column")
    assert done["reason"]["text"] == "No column is mapped to the cell name."
    with database.admin() as admin:
        saved = admin.execute(
            "SELECT last_test FROM intake.source WHERE id = %s", (space.mailbox_source,)
        ).fetchone()
    assert saved == (None,)


def test_a_source_with_no_file_fails_the_test_as_unreadable(
    client: TestClient, database: Database, root: Path
) -> None:
    space = new_space(database)
    with database.admin() as admin:
        seed_catalogue(admin, space.workspace)
        add_map(admin, space, space.mailbox_source)
    test = start(client, space, None, "nofile").json()["test"]
    run_jobs(database, root, space.workspace)
    done = read(client, space, test["id"])
    assert (done["state"], done["reason"]["code"], done["file_name"]) == (
        "failed",
        "file_unreadable",
        "No file yet",
    )


def test_capabilities_and_other_workspaces(client: TestClient, database: Database, root: Path) -> None:
    space, other = ready(database, root), ready(database, root)
    engineer = {**space.engineer, "Idempotency-Key": "e"}
    denied = client.post(f"{base(space)}/sources/{space.mailbox_source}/test", headers=engineer)
    assert denied.status_code == 403
    test = start(client, space, None, "mine").json()["test"]["id"]
    run_jobs(database, root, space.workspace)
    own = f"{base(space)}/sources/{space.mailbox_source}/tests/{test}"
    assert client.get(own, headers=other.admin).status_code == 404
    crossed = f"{base(other)}/sources/{other.mailbox_source}/tests/{test}"
    assert client.get(crossed, headers=other.admin).status_code == 404
    assert client.get(f"{crossed}/rejects", headers=other.admin).status_code == 404
    assert start(client, other, None, "x").status_code == 202
    stranger = f"{base(other)}/sources/{space.mailbox_source}/test"
    assert client.post(stranger, headers={**other.admin, "Idempotency-Key": "y"}).status_code == 404


# Database tests for the source test: the job, its result, the 409, drafts, rejects and what it never writes.
