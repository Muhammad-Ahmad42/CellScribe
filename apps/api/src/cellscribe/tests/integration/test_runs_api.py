from collections.abc import Iterator
from uuid import UUID

import pytest
from fastapi.testclient import TestClient

from cellscribe.tests.integration.analysis_tools import one
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.runs_tools import (
    DAY,
    OTHER,
    body,
    finished_run,
    new_client,
    new_rig,
    read,
    start,
    started_ids,
)

pytestmark = pytest.mark.integration
ITEM_KEYS = {
    "id",
    "kind",
    "day",
    "trigger",
    "scope",
    "started_at",
    "finished_at",
    "state",
    "file_count",
    "health_score",
    "health_missing",
    "issue_counts",
    "issues_missing",
    "superseded_by",
    "superseded_by_started_at",
    "partial",
}
RUN_KEYS = {
    "id",
    "kind",
    "trigger",
    "day",
    "state",
    "scope",
    "started_at",
    "finished_at",
    "file_count",
    "cell_count",
    "health_score",
    "load_id",
    "report_id",
    "superseded_by",
    "superseded_by_started_at",
    "failure",
    "steps",
    "files",
    "summary",
    "allowed_actions",
    "withheld_actions",
    "partial",
    "stale",
    "checked_at",
}


@pytest.fixture(scope="module")
def client(database: Database) -> Iterator[TestClient]:
    yield from new_client(database)


def test_runs_start_makes_one_queued_run_and_one_job_per_day(client: TestClient, database: Database) -> None:
    rig = new_rig(database, [DAY, OTHER])
    answer = start(client, rig, body(OTHER, DAY))
    assert answer.status_code == 202, answer.text
    found = answer.json()
    assert [each["day"] for each in found["runs"]] == [OTHER.isoformat(), DAY.isoformat()]
    assert all(each["job"]["id"].isdigit() for each in found["runs"])
    assert found["job"] == found["runs"][0]["job"]
    assert found["runs"][0]["job"] != found["runs"][1]["job"]
    rows = one(
        database,
        "SELECT state, kind, scope_kind, job_id FROM analysis.run WHERE workspace_id = %s ORDER BY day",
        (rig.scene.workspace,),
    )
    assert [row[:3] for row in rows] == [("queued", "ad_hoc", "day")] * 2
    assert {str(row[3]) for row in rows} == {each["job"]["id"] for each in found["runs"]}
    audited = one(
        database,
        "SELECT count(*) FROM audit.event WHERE workspace_id = %s AND action = 'run.started'",
        (rig.scene.workspace,),
    )
    assert audited == [(2,)]


def test_runs_the_same_key_and_body_answer_the_same_runs_and_another_body_is_refused(
    client: TestClient, database: Database
) -> None:
    rig = new_rig(database, [DAY, OTHER])
    first = start(client, rig, body(DAY), key="one-press")
    again = start(client, rig, body(DAY), key="one-press")
    assert again.status_code == 202
    assert again.json() == first.json()
    assert again.headers["Idempotent-Replayed"] == "true"
    other = start(client, rig, body(OTHER), key="one-press")
    assert other.status_code == 422
    assert other.json()["type"] == "/problems/idempotency-key-reused"
    count = one(database, "SELECT count(*) FROM analysis.run WHERE workspace_id = %s", (rig.scene.workspace,))
    assert count == [(1,)]


def test_runs_the_list_shows_a_queued_run_with_missing_reasons_never_zeros(
    client: TestClient, database: Database
) -> None:
    rig = new_rig(database)
    (run,) = started_ids(start(client, rig, body(DAY, cells={"kind": "all"}, kpi_slots=[1])))
    page = client.get(f"{rig.base}/runs", headers=rig.viewer)
    assert page.status_code == 200, page.text
    found = page.json()
    assert set(found) == {"data", "next_cursor", "stale", "allowed_actions", "withheld_actions"}
    assert found["allowed_actions"] == []
    assert found["withheld_actions"][0]["action"] == "start"
    assert found["withheld_actions"][0]["code"] == "missing_capability"
    assert found["withheld_actions"][0]["required_roles"]
    (item,) = found["data"]
    assert set(item) == ITEM_KEYS
    assert item["id"] == str(run)
    assert item["state"] == "queued"
    assert item["trigger"] == "manual"
    assert item["scope"] == {"cells": "all", "group_name": None, "cell_count": 0, "kpi_count": 1}
    assert item["health_score"] is None
    assert item["health_missing"] == {"code": "not_scored_yet", "text": "Not scored yet"}
    assert item["issue_counts"] is None
    assert item["issues_missing"]["code"] == "not_ranked_yet"
    assert item["file_count"] == 0
    assert item["partial"] is None
    assert found["next_cursor"] is None


def test_runs_a_finished_run_reads_with_steps_files_summary_and_an_etag(
    client: TestClient, database: Database
) -> None:
    rig = new_rig(database, bad={DAY: [0, 1]})
    run = finished_run(client, database, rig)
    answer = read(client, rig, run)
    assert answer.status_code == 200, answer.text
    found = answer.json()
    assert set(found) == RUN_KEYS
    assert found["state"] == "done"
    version = one(database, "SELECT version FROM analysis.run WHERE id = %s", (run,))[0][0]
    assert answer.headers["ETag"] == f'"{version}"'
    assert [each["key"] for each in found["steps"]][:2] == ["read_files", "check_data_health"]
    assert len(found["steps"]) == 8
    states = {each["key"]: each["state"] for each in found["steps"]}
    assert states["read_files"] == states["rank_impact"] == "done"
    assert states["write_notes"] == states["check_numbers"] == "done"
    assert found["steps"][0]["done_by_load"] is True
    assert found["steps"][1]["figure"] == {"value": 90.0, "of": 100.0, "unit": "points"}
    assert found["health_score"] == 90
    assert found["file_count"] == 1
    assert found["load_id"] == str(rig.scene.loads[DAY])
    assert found["files"] == [
        {"load_id": str(rig.scene.loads[DAY]), "file_name": f"KPI_{DAY}.csv", "health_score": 90}
    ]
    assert found["report_id"] is None
    assert found["failure"] is None
    assert found["scope"]["cells"] == {"kind": "all"}
    assert found["allowed_actions"] == []


def test_runs_the_summary_counts_issues_and_reads_the_note_and_figure_parts(
    client: TestClient, database: Database
) -> None:
    rig = new_rig(database, bad={DAY: [0, 1]})
    run = finished_run(client, database, rig)
    summary = read(client, rig, run).json()["summary"]
    assert summary["issues"]["all"] > 0
    assert summary["issues"]["all"] == sum(summary["issues"][each] for each in ("critical", "major", "minor"))
    for part in ("notes", "figures"):
        assert summary[part]["status"] == "ok"
        assert summary[part]["value"] is not None
        assert summary[part]["trace_id"] is None
    listed = client.get(f"{rig.base}/runs?state=done", headers=rig.engineer).json()["data"]
    assert [each["id"] for each in listed] == [str(run)]
    assert listed[0]["issue_counts"] == summary["issues"]
    assert listed[0]["issues_missing"] is None
    assert listed[0]["health_score"] == 90
    assert listed[0]["file_count"] == 1


def test_runs_the_list_pages_with_a_cursor_and_filters_by_trigger_and_day(
    client: TestClient, database: Database
) -> None:
    rig = new_rig(database, [DAY, OTHER])
    ids = started_ids(start(client, rig, body(OTHER, DAY)))
    first = client.get(f"{rig.base}/runs?limit=1", headers=rig.engineer).json()
    assert len(first["data"]) == 1
    assert first["next_cursor"]
    second = client.get(f"{rig.base}/runs?limit=1&cursor={first['next_cursor']}", headers=rig.engineer).json()
    assert {first["data"][0]["id"], second["data"][0]["id"]} == {str(each) for each in ids}
    assert second["next_cursor"] is None
    by_day = client.get(f"{rig.base}/runs?day={OTHER}", headers=rig.engineer).json()["data"]
    assert [each["day"] for each in by_day] == [OTHER.isoformat()]
    manual = client.get(f"{rig.base}/runs?trigger=manual,email", headers=rig.engineer).json()["data"]
    assert len(manual) == 2
    none = client.get(f"{rig.base}/runs?trigger=schedule", headers=rig.engineer).json()["data"]
    assert none == []
    assert client.get(f"{rig.base}/runs?trigger=weekly", headers=rig.engineer).status_code == 422
    assert client.get(f"{rig.base}/runs?cursor=nonsense", headers=rig.engineer).status_code == 422
    running = client.get(f"{rig.base}/runs?state=running", headers=rig.engineer).json()["data"]
    assert len(running) == 2
    assert UUID(running[0]["id"])


# Integration tests of the runs API: start, the list, one run, its summary, the ETag, paging and filters.
