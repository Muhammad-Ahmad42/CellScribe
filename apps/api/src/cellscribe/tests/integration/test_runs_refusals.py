from collections.abc import Iterator
from datetime import timedelta
from typing import Any
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

from cellscribe.tests.integration.analysis_tools import one
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.runs_tools import (
    DAY,
    OTHER,
    body,
    command,
    new_client,
    new_rig,
    read,
    start,
    started_ids,
)

pytestmark = pytest.mark.integration


@pytest.fixture(scope="module")
def client(database: Database) -> Iterator[TestClient]:
    yield from new_client(database)


def errors_of(client: TestClient, database: Database, request: dict[str, Any]) -> list[dict[str, str]]:
    rig = new_rig(database)
    answer = start(client, rig, request)
    assert answer.status_code == 422, answer.text
    assert answer.headers["content-type"].startswith("application/problem+json")
    assert answer.json()["type"] == "/problems/validation"
    assert one(
        database, "SELECT count(*) FROM analysis.run WHERE workspace_id = %s", (rig.scene.workspace,)
    ) == [(0,)]
    found: list[dict[str, str]] = answer.json()["errors"]
    return found


def test_runs_unknown_cell_names_are_refused_at_the_names(client: TestClient, database: Database) -> None:
    rig = new_rig(database)
    name = one(database, "SELECT name FROM net.cell WHERE workspace_id = %s LIMIT 1", (rig.scene.workspace,))[
        0
    ][0]
    request = body(cells={"kind": "list", "names": [name, "NR_9999_1", "NR_0412_9"]})
    answer = start(client, rig, request)
    assert answer.status_code == 422
    (error,) = answer.json()["errors"]
    assert error["pointer"] == "/cells/names"
    assert error["code"] == "unknown_cells"
    assert "NR_9999_1, NR_0412_9" in error["detail"]


def test_runs_a_known_list_starts_a_scoped_run_that_keeps_the_cell_ids(
    client: TestClient, database: Database
) -> None:
    rig = new_rig(database)
    names = [
        row[0]
        for row in one(database, "SELECT name FROM net.cell WHERE workspace_id = %s", (rig.scene.workspace,))
    ]
    (run,) = started_ids(start(client, rig, body(cells={"kind": "list", "names": names[:2]}, kpi_slots=[1])))
    row = one(database, "SELECT scope_kind, cell_count FROM analysis.run WHERE id = %s", (run,))[0]
    assert row == ("scoped", 2)
    scope = read(client, rig, run).json()["scope"]
    assert scope["cells"]["kind"] == "list"
    assert sorted(scope["cells"]["names"]) == sorted(names[:2])
    assert scope["kpi_slots"] == [1]
    assert scope["kpi_count"] == 1


def test_runs_a_day_with_no_current_load_is_refused_at_the_first_day(
    client: TestClient, database: Database
) -> None:
    (error,) = errors_of(client, database, body(DAY - timedelta(days=30)))
    assert error["pointer"] == "/first_day"
    assert error["code"] == "no_load_for_day"
    assert "No files are loaded for" in error["detail"]


def test_runs_more_than_31_days_is_refused_at_the_last_day(client: TestClient, database: Database) -> None:
    (error,) = errors_of(client, database, body(DAY - timedelta(days=31), DAY))
    assert error["pointer"] == "/last_day"
    assert error["code"] == "range_too_long"
    assert error["detail"] == "Choose 31 days or fewer."


def test_runs_cells_left_out_must_be_distinct_positive_and_at_most_5000(
    client: TestClient, database: Database
) -> None:
    for ids in ([4107, 4107], [0, 5], [-3], list(range(1, 5002))):
        (error,) = errors_of(client, database, body(excluded_cell_ids=ids))
        assert error["pointer"] == "/excluded_cell_ids"
        assert "code" not in error


def test_runs_a_last_day_before_the_first_is_refused(client: TestClient, database: Database) -> None:
    (error,) = errors_of(client, database, body(DAY, OTHER))
    assert error["pointer"] == "/last_day"


def test_runs_a_group_that_does_not_exist_is_refused(client: TestClient, database: Database) -> None:
    (error,) = errors_of(client, database, body(cells={"kind": "group", "group_id": str(uuid4())}))
    assert error["pointer"] == "/cells/group_id"


def test_runs_a_member_of_another_workspace_gets_404_everywhere(
    client: TestClient, database: Database
) -> None:
    mine, theirs = new_rig(database), new_rig(database)
    (run,) = started_ids(start(client, mine, body()))
    wrong = f"/v1/workspaces/{mine.scene.workspace}"
    keyed = {**theirs.engineer, "Idempotency-Key": "k"}
    assert client.get(f"{wrong}/runs", headers=theirs.engineer).status_code == 404
    assert client.get(f"{wrong}/runs/{run}", headers=theirs.engineer).status_code == 404
    assert client.post(f"{wrong}/runs", json=body(), headers=keyed).status_code == 404
    assert client.post(f"{wrong}/runs/{run}/cancel", headers=keyed).status_code == 404
    assert client.post(f"{wrong}/runs/{run}/retry", headers=keyed).status_code == 404
    assert read(client, theirs, run).status_code == 404
    assert command(client, theirs, run, "cancel").status_code == 404
    assert read(client, mine, run).status_code == 200


def test_runs_a_viewer_reads_but_cannot_start_cancel_or_retry(client: TestClient, database: Database) -> None:
    rig = new_rig(database)
    (run,) = started_ids(start(client, rig, body()))
    assert client.get(f"{rig.base}/runs/{run}", headers=rig.viewer).status_code == 200
    refused = start(client, rig, body(), who="viewer")
    assert refused.status_code == 403
    assert refused.json()["required_roles"]
    for name in ("cancel", "retry"):
        sent = client.post(f"{rig.base}/runs/{run}/{name}", headers={**rig.viewer, "Idempotency-Key": "v"})
        assert sent.status_code == 403
        assert sent.json()["required_roles"]
    held = client.get(f"{rig.base}/runs/{run}", headers=rig.viewer).json()
    assert held["allowed_actions"] == []
    assert [each["action"] for each in held["withheld_actions"]] == ["cancel"]
    assert held["withheld_actions"][0]["required_roles"]


# Integration tests of the runs API refusals: the five 422s with their codes, another workspace, a viewer.
