from collections.abc import Iterator
from dataclasses import replace
from datetime import UTC, datetime, time

import pytest
from fastapi.testclient import TestClient

from cellscribe.tests.integration.analysis_tools import add_load, drain, enqueue_handover, one
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.runs_tools import (
    DAY,
    OTHER,
    body,
    command,
    finished_run,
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


def kill_job(database: Database, job: str) -> None:
    with database.admin() as admin:
        admin.execute(
            "UPDATE core.job SET failed_at = now(), attempts = max_attempts WHERE id = %s", (int(job),)
        )


def test_runs_a_queued_run_cancels_at_once_and_the_answer_replays(
    client: TestClient, database: Database
) -> None:
    rig = new_rig(database)
    (run,) = started_ids(start(client, rig, body()))
    answer = command(client, rig, run, "cancel", key="stop-1")
    assert answer.status_code == 202, answer.text
    found = answer.json()
    assert found["run"]["state"] == "cancelled"
    assert found["run"]["summary"] is None
    assert found["run"]["allowed_actions"] == []
    assert {each["state"] for each in found["run"]["steps"][2:]} == {"not_run"}
    assert found["job"]["id"].isdigit()
    version = one(database, "SELECT version FROM analysis.run WHERE id = %s", (run,))[0][0]
    assert answer.headers["ETag"] == f'"{version}"'
    again = command(client, rig, run, "cancel", key="stop-1")
    assert again.json() == found
    assert again.headers["Idempotent-Replayed"] == "true"
    refused = command(client, rig, run, "cancel")
    assert refused.status_code == 409
    assert refused.json()["type"] == "/problems/run-not-cancellable"
    actions = one(
        database,
        "SELECT count(*) FROM audit.event WHERE workspace_id = %s AND action = 'run.cancel_requested'",
        (rig.scene.workspace,),
    )
    assert actions == [(1,)]
    listed = client.get(f"{rig.base}/runs", headers=rig.engineer).json()["data"][0]
    assert listed["state"] == "cancelled"
    assert listed["issues_missing"]["code"] == "stopped_before_ranking"
    assert client.get(f"{rig.base}/runs?state=running", headers=rig.engineer).json()["data"] == []


def test_runs_a_running_run_goes_to_stopping_when_cancelled(client: TestClient, database: Database) -> None:
    rig = new_rig(database)
    (run,) = started_ids(start(client, rig, body()))
    with database.admin() as admin:
        admin.execute("UPDATE analysis.run SET state = 'running' WHERE id = %s", (run,))
    answer = command(client, rig, run, "cancel")
    assert answer.status_code == 202
    assert answer.json()["run"]["state"] == "stopping"
    assert answer.json()["run"]["allowed_actions"] == []


def test_runs_a_dead_job_reads_as_failed_with_attempts_exhausted_and_retries(
    client: TestClient, database: Database
) -> None:
    rig = new_rig(database)
    answer = start(client, rig, body())
    (run,) = started_ids(answer)
    with database.admin() as admin:
        admin.execute("UPDATE analysis.run SET state = 'running' WHERE id = %s", (run,))
    kill_job(database, answer.json()["job"]["id"])
    found = read(client, rig, run).json()
    assert found["state"] == "failed"
    assert found["failure"].startswith("Read the files failed.")
    failed = [each for each in found["steps"] if each["state"] == "failed"]
    assert [each["key"] for each in failed] == ["read_files"]
    assert failed[0]["reason"]["code"] == "attempts_exhausted"
    assert failed[0]["reason"]["attempts"] >= 1
    assert found["allowed_actions"] == ["cancel", "retry"]
    assert {each["state"] for each in found["steps"][1:]} == {"not_run"}
    listed = client.get(f"{rig.base}/runs", headers=rig.engineer).json()["data"][0]
    assert listed["state"] == "failed"
    assert listed["issues_missing"]["code"] == "stopped_before_ranking"
    retried = command(client, rig, run, "retry")
    assert retried.status_code == 202, retried.text
    assert retried.json()["run"]["state"] == "queued"
    assert retried.json()["run"]["allowed_actions"] == ["cancel"]
    assert retried.json()["job"]["id"] == answer.json()["job"]["id"]
    assert one(
        database,
        "SELECT count(*) FROM audit.event WHERE workspace_id = %s AND action = 'run.step_retried'",
        (rig.scene.workspace,),
    ) == [(1,)]


def test_runs_a_queued_run_cannot_be_retried(client: TestClient, database: Database) -> None:
    rig = new_rig(database)
    (run,) = started_ids(start(client, rig, body()))
    refused = command(client, rig, run, "retry")
    assert refused.status_code == 409
    assert refused.json()["type"] == "/problems/run-not-retryable"


def test_runs_an_unreadable_file_gives_a_failed_run_that_is_not_retryable(
    client: TestClient, database: Database
) -> None:
    rig = new_rig(database, [DAY])
    with database.admin() as admin:
        load = add_load(admin, rig.scene.workspace, rig.scene.source, OTHER, state="failed")
    scene = replace(rig.scene, loads={**rig.scene.loads, OTHER: load})
    enqueue_handover(database, scene, OTHER)
    drain(database)
    page = client.get(f"{rig.base}/runs?day={OTHER}", headers=rig.engineer).json()["data"]
    (item,) = page
    assert item["state"] == "failed"
    assert item["trigger"] == "schedule"
    assert item["health_missing"]["code"] == "file_unreadable"
    assert item["issues_missing"]["code"] == "stopped_before_ranking"
    assert item["file_count"] == 1
    found = read(client, rig, item["id"]).json()
    assert found["steps"][0]["reason"]["code"] == "file_unreadable"
    assert found["steps"][0]["reason"]["load_id"] == str(load)
    assert found["allowed_actions"] == []
    assert found["files"][0]["health_score"] is None
    refused = command(client, rig, found["id"], "retry")
    assert refused.status_code == 409
    assert refused.json()["type"] == "/problems/run-not-retryable"


def test_runs_a_second_whole_day_run_replaces_the_first_and_the_list_says_when(
    client: TestClient, database: Database
) -> None:
    rig = new_rig(database, bad={DAY: [0]})
    older = finished_run(client, database, rig)
    newer = finished_run(client, database, rig)
    first = read(client, rig, older).json()
    assert first["state"] == "superseded"
    assert first["superseded_by"] == str(newer)
    assert first["superseded_by_started_at"] is not None
    assert first["summary"] is not None
    items = {each["id"]: each for each in client.get(f"{rig.base}/runs", headers=rig.engineer).json()["data"]}
    assert items[str(older)]["superseded_by_started_at"] == first["superseded_by_started_at"]
    assert items[str(newer)]["state"] == "done"
    assert items[str(newer)]["superseded_by"] is None
    only_done = client.get(f"{rig.base}/runs?state=done", headers=rig.engineer).json()["data"]
    assert [each["id"] for each in only_done] == [str(newer)]


def test_runs_partial_and_stale_marks_follow_the_files_the_day_expected(
    client: TestClient, database: Database
) -> None:
    rig = new_rig(database)
    moment = datetime.combine(DAY, time(12), tzinfo=UTC)
    with database.admin() as admin:
        admin.execute(
            "UPDATE intake.source SET expected_daily = 2, usual_arrival = %s WHERE id = %s",
            (time(6), rig.scene.source),
        )
        admin.execute(
            "UPDATE intake.file SET received_at = %s WHERE workspace_id = %s", (moment, rig.scene.workspace)
        )
    run = finished_run(client, database, rig)
    found = read(client, rig, run).json()
    assert found["partial"] == {"files_loaded": 1, "files_expected": 2, "load_id": str(rig.scene.loads[DAY])}
    assert found["stale"]["usual_at"] == "06:00"
    assert datetime.fromisoformat(found["stale"]["last_file_at"]) == moment
    page = client.get(f"{rig.base}/runs", headers=rig.engineer).json()
    assert page["stale"] == found["stale"]
    assert page["data"][0]["partial"] == found["partial"]


def test_runs_no_marks_when_files_are_complete_and_fresh(client: TestClient, database: Database) -> None:
    rig = new_rig(database)
    run = finished_run(client, database, rig)
    found = read(client, rig, run).json()
    assert found["partial"] is None
    assert found["stale"] is None


# Integration tests of run states through the routes: cancel, retry, dead job, failed load, replaced, marks.
