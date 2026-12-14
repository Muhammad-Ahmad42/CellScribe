import re
from datetime import date, datetime, timedelta
from typing import Any

import pytest

from cellscribe.modules.analysis.catalogue.start_rows import CAUSES, SIGNATURES
from cellscribe.tests.integration.seed_compare import differences, same_time
from cellscribe.tests.integration.seed_tools import EXPECTED, RAW, Loaded

pytestmark = pytest.mark.integration

RUNS = EXPECTED["runs"]
WORKSPACE = RUNS["workspace"]
VIEWER = RUNS["viewer"]
JOB_RUN = RUNS["jobRunId"]
TOLERANCE = timedelta(seconds=90)
TIMES = ("started_at", "finished_at", "superseded_by_started_at")
LOADED_DAYS = {each["first_day"] for each in RAW["loads"]}
KNOWN_LIST = {
    "issue_counts": "no issues are seeded, so a finished run counts 0 where the mock counts 24 to 31",
    "file_count": "no load names 18 Nov, so the run F4 shows reads no file where the mock says 4",
    "partial": "the 15 Nov run's mark names a load the seed lacks; live marks follow the source's hours",
}
KNOWN_RUN = {
    "load_id": "four files were read, so no one load names the run; the mock names the first",
    "report_id": "reports are 5.8's; the run holds none",
    "steps": "the check-numbers step is done without a figure or a held-back warning; times are the seed's",
    "summary": "no issues, episodes, notes or figures are seeded",
}


def top(line: str) -> str:
    return str(re.findall(r"\w+", line.split(":", maxsplit=1)[0])[0])


def read(loaded: Loaded, url: str) -> dict[str, Any]:
    found = loaded.client.get(f"/v1/workspaces/{WORKSPACE}{url}", headers=loaded.headers(VIEWER))
    assert found.status_code == 200, found.text
    body: dict[str, Any] = found.json()
    return body


def moved_day(loaded: Loaded, day: str) -> str:
    seeded = date.fromisoformat(RAW["clock"][:10])
    return (
        date.fromisoformat(day) + timedelta(days=(datetime.now().astimezone().date() - seeded).days)
    ).isoformat()


def shifted(loaded: Loaded, live: dict[str, Any], wanted: dict[str, Any]) -> dict[str, Any]:
    out = dict(wanted)
    for key in TIMES:
        if wanted.get(key) and live.get(key) and same_time(live[key], wanted[key], loaded.offset, TOLERANCE):
            out[key] = live[key]
    if wanted.get("day") and live.get("day") == moved_day(loaded, wanted["day"]):
        out["day"] = live["day"]
    return out


def list_pairs(loaded: Loaded) -> tuple[list[dict[str, Any]], dict[str, dict[str, Any]]]:
    live = read(loaded, "/runs?limit=200")
    assert (live["next_cursor"], live["stale"]) == (None, None)
    assert live["allowed_actions"] == RUNS["listRuns"]["allowed_actions"]
    assert live["withheld_actions"] == RUNS["listRuns"]["withheld_actions"]
    return live["data"], {each["id"]: each for each in RUNS["listRuns"]["data"]}


def test_the_live_list_holds_the_mock_runs_on_loaded_days_and_one_more(loaded: Loaded) -> None:
    live, expected = list_pairs(loaded)
    ids = [each["id"] for each in live]
    extra = [each for each in ids if each not in expected]
    assert extra == [
        next(each["id"] for each in RAW["runs"] if each["day"] == "2026-11-16" and each["id"] not in expected)
    ]
    kept = [
        each["id"] for each in RUNS["listRuns"]["data"] if each["day"] in LOADED_DAYS or each["id"] == JOB_RUN
    ]
    assert [each for each in ids if each not in extra] == kept
    assert len(kept) == len(RAW["runs"]) - 1 < len(expected)


def test_each_live_run_matches_the_mock_except_the_named_fields(loaded: Loaded) -> None:
    live, expected = list_pairs(loaded)
    seen: dict[str, set[str]] = {}
    for item in live:
        if item["id"] not in expected:
            continue
        for line in differences(item, shifted(loaded, item, expected[item["id"]])):
            seen.setdefault(line.split(":")[0].split("/")[1], set()).add(item["id"])
    assert set(seen) == set(KNOWN_LIST), KNOWN_LIST
    assert seen["file_count"] == {JOB_RUN}
    assert seen["partial"] == {each["id"] for each in expected.values() if each["partial"]}
    counted = {
        each["id"]
        for each in expected.values()
        if each["issue_counts"] and each["id"] in {i["id"] for i in live}
    }
    assert seen["issue_counts"] == counted


def test_the_run_of_f4_is_running_on_rank_by_impact_and_holds_its_job(loaded: Loaded) -> None:
    body = read(loaded, f"/runs/{JOB_RUN}")
    assert body["state"] == "running"
    states = {each["key"]: each["state"] for each in body["steps"]}
    assert states["rank_impact"] == "running"
    assert [states[key] for key in ("read_files", "match_signatures", "find_causes")] == [
        "done",
        "done",
        "waiting",
    ]
    job = next(
        each for each in EXPECTED["jobs"]["list"] if each["target"] and each["target"]["id"] == JOB_RUN
    )
    with loaded.database.admin(loaded.name) as admin:
        found = admin.execute("SELECT job_id FROM analysis.run WHERE id = %s", (JOB_RUN,)).fetchone()
        kind = admin.execute("SELECT kind, step FROM core.job WHERE id = %s", (int(job["id"]),)).fetchone()
    assert found == (int(job["id"]),)
    assert kind == ("analyse", "rank_impact")


def test_get_run_of_the_17_nov_run_differs_from_the_mock_only_in_the_named_fields(loaded: Loaded) -> None:
    wanted = RUNS["getRun"]
    live = read(loaded, f"/runs/{wanted['id']}")
    expected = shifted(loaded, live, {**wanted, "checked_at": live["checked_at"]})
    seen = {top(line) for line in differences(live, expected)} - {
        "started_at",
        "finished_at",
    }
    assert seen == set(KNOWN_RUN), KNOWN_RUN
    kept = ("key", "state", "done_by_load")
    assert [{k: v for k, v in each.items() if k in kept} for each in live["steps"]] == [
        {k: v for k, v in each.items() if k in kept} for each in wanted["steps"]
    ]
    unlike = [
        (a["key"])
        for a, b in zip(live["steps"], wanted["steps"], strict=True)
        if (a["figure"], a["warnings"]) != (b["figure"], b["warnings"])
    ]
    assert unlike == ["check_numbers"]


def test_the_failed_and_cancelled_runs_read_as_the_mock_shows_them(loaded: Loaded) -> None:
    live, expected = list_pairs(loaded)
    by_state = {each["state"]: each for each in live if each["id"] in expected}
    assert by_state["failed"]["health_missing"] == expected[by_state["failed"]["id"]]["health_missing"]
    assert by_state["cancelled"]["issues_missing"] == expected[by_state["cancelled"]["id"]]["issues_missing"]
    assert by_state["superseded"]["superseded_by"] == expected[by_state["superseded"]["id"]]["superseded_by"]
    assert by_state["superseded"]["superseded_by_started_at"] is not None


def test_every_workspace_gets_the_starting_catalogue_and_runs_stay_in_north(loaded: Loaded) -> None:
    with loaded.database.admin(loaded.name) as admin:
        causes = admin.execute(
            "SELECT workspace_id::text, count(*) FROM analysis.cause_type GROUP BY 1"
        ).fetchall()
        signatures = admin.execute(
            "SELECT workspace_id::text, count(*) FROM analysis.fault_signature GROUP BY 1"
        ).fetchall()
        runs = admin.execute("SELECT DISTINCT workspace_id::text FROM analysis.run").fetchall()
    spaces = {each["id"] for each in RAW["workspaces"]}
    assert {str(k): v for k, v in causes} == dict.fromkeys(spaces, len(CAUSES))
    assert {str(k): v for k, v in signatures} == dict.fromkeys(spaces, len(SIGNATURES))
    assert runs == [(WORKSPACE,)]


def test_each_run_holds_eight_steps_and_the_loads_of_its_day(loaded: Loaded) -> None:
    with loaded.database.admin(loaded.name) as admin:
        steps = admin.execute("SELECT count(*) FROM analysis.run_step GROUP BY run_id").fetchall()
        crossed = admin.execute(
            "SELECT count(*) FROM analysis.run_load rl JOIN analysis.run r ON r.id = rl.run_id "
            "JOIN intake.load l ON l.id = rl.load_id WHERE l.first_day <> r.day"
        ).fetchone()
    assert set(steps) == {(8,)}
    assert crossed == (0,)
    assert len(RAW["run_steps"]) == 8 * len(RAW["runs"])


# The 5.3 seed on the live runs reads: the list and one run against the mocks, F4's run, catalogue and links.
