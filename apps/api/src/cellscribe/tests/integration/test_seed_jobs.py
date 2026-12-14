from datetime import timedelta
from typing import Any

import pytest

from cellscribe.tests.integration.seed_compare import same_time
from cellscribe.tests.integration.seed_tools import EXPECTED, Loaded

pytestmark = pytest.mark.integration

TOLERANCE = timedelta(seconds=90)
TIMES = ("run_after", "queued_at", "started_at", "failed_at")
KNOWN = {
    "label": "ingest and load are registered; the other Phase 5 kinds read Background job",
    "step": "the load's step texts are the job's own; F4's fixture words them differently (backlog)",
    "target": "the resolvers of run, email and report jobs arrive with their modules",
    "started_at": "a running job's start is its lock time, which the seed sets to the load time",
}
WORKSPACE = EXPECTED["jobs"]["workspace"]
VIEWER = EXPECTED["jobs"]["viewer"]


def live_jobs(loaded: Loaded) -> list[dict[str, Any]]:
    url = f"/v1/workspaces/{WORKSPACE}/jobs"
    body = loaded.client.get(url, headers=loaded.headers(VIEWER)).json()
    assert body["next_cursor"] is None
    data: list[dict[str, Any]] = body["data"]
    return data


def field_differences(loaded: Loaded, live: dict[str, Any], expected: dict[str, Any]) -> set[str]:
    found: set[str] = set()
    for key, value in expected.items():
        if key == "failure" and value is not None:
            same = live[key]["code"] == value["code"] and live[key]["trace_id"].startswith(value["trace_id"])
        elif key in TIMES and value is not None and live[key] is not None:
            same = same_time(live[key], value, loaded.offset, TOLERANCE)
        else:
            same = live[key] == value
        if not same:
            found.add(key)
    return found


def test_the_job_list_matches_the_mock_except_the_named_differences(loaded: Loaded) -> None:
    live, expected = live_jobs(loaded), {job["id"]: job for job in EXPECTED["jobs"]["list"]}
    assert {job["id"] for job in live} == set(expected)
    seen: set[str] = set()
    for job in live:
        seen |= field_differences(loaded, job, expected[job["id"]])
    assert seen == set(KNOWN)


def test_the_job_list_orders_by_state_then_id_where_the_mock_orders_by_time(loaded: Loaded) -> None:
    live = live_jobs(loaded)
    ranks = {"failed": 0, "running": 1, "waiting": 2}
    assert [(ranks[job["state"]], int(job["id"])) for job in live] == sorted(
        (ranks[job["state"]], int(job["id"])) for job in live
    )
    mock_order = [job["id"] for job in EXPECTED["jobs"]["list"]]
    assert [job["id"] for job in live] != mock_order


def test_the_summary_counts_match_and_files_in_progress_lists_the_running_load_only(loaded: Loaded) -> None:
    url = f"/v1/workspaces/{WORKSPACE}/jobs/summary"
    live = loaded.client.get(url, headers=loaded.headers(VIEWER)).json()
    expected = EXPECTED["jobs"]["summary"]
    for key in ("running", "waiting", "failed"):
        assert live[key] == expected[key]
    assert same_time(live["oldest_waiting_at"], expected["oldest_waiting_at"], loaded.offset, TOLERANCE)
    assert [(each["name"], each["load_id"]) for each in live["files_in_progress"]] == [
        (each["name"], each["load_id"]) for each in expected["files_in_progress"] if each["load_id"]
    ]
    assert [each["name"] for each in expected["files_in_progress"]] == [
        "KPI_NR_18Nov.xlsx",
        "KPI_TA_18Nov.xlsx",
    ]


# F4's jobs API on the seeded queue: each field, the named differences, the order and the summary.
