from collections.abc import Iterator
from pathlib import Path
from typing import Any
from uuid import UUID

import pytest
from fastapi.testclient import TestClient

from cellscribe.core.ids import uuid7
from cellscribe.tests.integration.access_app import access_app
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.norm_tools import csv_of, days_ago, load_file, new_feed, text_day
from cellscribe.tests.integration.sources_tools import KEY, Space, new_space

pytestmark = pytest.mark.integration
HEADER = "Date,Cell Name,Cell Availability (%)"
RUN = (
    "INSERT INTO analysis.run (id, workspace_id, kind, day, model_versions, state, started_at) "
    "VALUES (%s, %s, 'daily', %s, '{}', %s, now() - %s::interval)"
)


@pytest.fixture(scope="module")
def client(database: Database) -> Iterator[TestClient]:
    with TestClient(access_app(database, KEY), raise_server_exceptions=False) as found:
        yield found


def get(client: TestClient, space: Space, path: str) -> dict[str, Any]:
    answer = client.get(f"/v1/workspaces/{space.workspace}{path}", headers=space.admin)
    assert answer.status_code == 200, answer.text
    body: dict[str, Any] = answer.json()
    return body


def loaded_space(database: Database, tmp_path: Path) -> Space:
    space = new_space(database)
    feed = new_feed(database, tmp_path, space.workspace)
    load_file(database, feed, csv_of(f"{text_day(days_ago(1))},NR_1,99", header=HEADER))
    return space


def add_run(database: Database, space: Space, load: str, state: str, age: str) -> UUID:
    run = uuid7()
    with database.admin() as admin:
        admin.execute(RUN, (run, space.workspace, days_ago(1), state, age))
        admin.execute("INSERT INTO analysis.run_load VALUES (%s, %s, %s)", (space.workspace, run, load))
    return run


def test_norm_load_run_is_null_until_a_run_read_the_load(
    client: TestClient, database: Database, tmp_path: Path
) -> None:
    space = loaded_space(database, tmp_path)
    newest = get(client, space, "/loads")["data"][0]
    assert newest["run"] is None
    assert get(client, space, f"/loads/{newest['id']}")["run"] is None
    assert get(client, space, "/load-days")["data"][0]["run"] is None


def test_norm_load_run_fills_the_three_load_reads_from_the_published_view(
    client: TestClient, database: Database, tmp_path: Path
) -> None:
    space = loaded_space(database, tmp_path)
    load = get(client, space, "/loads")["data"][0]["id"]
    run = add_run(database, space, load, "done", "1 hour")
    summary = get(client, space, "/loads")["data"][0]["run"]
    counts = {"all": 0, "critical": 0, "major": 0, "minor": 0}
    assert summary == {"id": str(run), "state": "done", "finished_at": None, "issue_counts": counts}
    assert get(client, space, f"/loads/{load}")["run"] == summary
    assert get(client, space, "/load-days")["data"][0]["run"] == {"id": str(run), "state": "done"}


def test_norm_load_run_prefers_a_run_that_is_not_superseded_then_the_newest(
    client: TestClient, database: Database, tmp_path: Path
) -> None:
    space = loaded_space(database, tmp_path)
    load = get(client, space, "/loads")["data"][0]["id"]
    add_run(database, space, load, "superseded", "1 minute")
    current = add_run(database, space, load, "done", "2 hours")
    assert get(client, space, "/loads")["data"][0]["run"]["id"] == str(current)
    newer = add_run(database, space, load, "queued", "1 second")
    assert get(client, space, "/loads")["data"][0]["run"]["id"] == str(newer)


def test_norm_load_run_does_not_cross_workspaces(
    client: TestClient, database: Database, tmp_path: Path
) -> None:
    space = loaded_space(database, tmp_path)
    other = new_space(database)
    load = get(client, space, "/loads")["data"][0]["id"]
    add_run(database, space, load, "done", "1 hour")
    assert get(client, other, "/loads")["data"] == []
    assert get(client, other, "/load-days")["data"] == []


# Tests the run field of getLoad, listLoads and listLoadDays, read from analysis.load_run.
