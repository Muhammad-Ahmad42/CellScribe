from datetime import date
from pathlib import Path
from typing import Any, cast

import pytest

from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.norm_tools import csv_of, days_ago, load_file, new_feed, text_day

pytestmark = pytest.mark.integration
HEADER = (
    "Date,Cell Name,Cell Availability (%),RRC Setup Success Rate (%),RRC Setup Successes,RRC Setup Attempts"
)


def line(day: int, cell: str, *values: str) -> str:
    return ",".join([text_day(days_ago(day)), cell, *(values or ("99", "98", "98", "100"))])


def jobs_of(database: Database, workspace: object, kind: str) -> dict[str, Any]:
    with database.admin() as admin:
        rows = admin.execute(
            "SELECT dedupe_key, payload FROM core.job WHERE workspace_id = %s AND kind = %s",
            (workspace, kind),
        ).fetchall()
    return {str(each[0]).split(":", 1)[1]: each[1] for each in rows}


def test_qa52_e4_the_stored_score_is_recomputed_from_its_stored_parts(
    database: Database, tmp_path: Path
) -> None:
    feed = new_feed(database, tmp_path)
    first = (line(3, "NR_1"), line(3, "NR_2"), line(3, "NR_3"), line(3, "NR_4"))
    file_id = load_file(database, feed, csv_of(*first, header=HEADER))
    mixed = (line(2, "NR_1"), line(2, "NR_2", "99", "", "", ""), line(2, "NR_3", "", "", "", ""))
    file_id = load_file(database, feed, csv_of(*mixed, line(1, "NR_1"), header=HEADER))
    with database.admin() as admin:
        stored = admin.execute(
            "SELECT health_score, health_parts FROM intake.load WHERE file_id = %s", (file_id,)
        ).fetchone()
        daily = admin.execute(
            "SELECT day, score, parts FROM intake.source_health WHERE workspace_id = %s ORDER BY day",
            (feed.workspace,),
        ).fetchall()
    assert stored is not None
    score = int(str(stored[0]))
    parts: dict[str, Any] = cast(dict[str, Any], stored[1])
    days = parts["days"]
    assert parts["formula"] == "usable_over_expected"
    assert len(days) == 2
    usable, expected = (sum(each[name] for each in days.values()) for name in ("usable", "expected"))
    assert score == min(100, (200 * usable + expected) // (2 * expected))
    for each in days.values():
        assert each["reported"] == each["usable"] + each["outage"] + each["incomplete"]
    kept = {cast(date, row[0]).isoformat(): (row[1], row[2]) for row in daily}
    for day, each in days.items():
        assert kept[day][1] == each
        assert kept[day][0] == min(100, (200 * each["usable"] + each["expected"]) // (2 * each["expected"]))


def test_qa52_e4_a_loaded_day_below_the_threshold_and_a_failed_load_hand_on_5_6s_notify_jobs(
    database: Database, tmp_path: Path
) -> None:
    feed = new_feed(database, tmp_path)
    load_file(database, feed, csv_of(line(2, "NR_1"), line(2, "NR_2"), line(2, "NR_3"), header=HEADER))
    low = load_file(database, feed, csv_of(line(1, "NR_1"), header=HEADER))
    bad = load_file(database, feed, csv_of("not a date,NR_1,1,1,1,1", header=HEADER))
    with database.admin() as admin:
        loads = {
            str(each[0]): each[1]
            for each in admin.execute(
                "SELECT file_id, id FROM intake.load WHERE workspace_id = %s", (feed.workspace,)
            ).fetchall()
        }
    notes = jobs_of(database, feed.workspace, "notify")
    day = days_ago(1).isoformat()
    health = {"load_id": str(loads[str(low)]), "day": day, "event": "data_health_low"}
    parse = {"load_id": str(loads[str(bad)]), "event": "parse_failed"}
    assert notes == {f"notify:data_health_low:{day}": health, f"notify:parse_failed:{loads[str(bad)]}": parse}
    late = jobs_of(database, feed.workspace, "alert_check")
    assert late[f"alert_check:{day}"] == {"day": day}
    rollup = jobs_of(database, feed.workspace, "rollup")[f"rollup:{loads[str(low)]}"]
    assert rollup == {"load_id": str(loads[str(low)]), "days": [day]}
    assert jobs_of(database, feed.workspace, "analyse")[f"analyse:{loads[str(bad)]}"] == {
        "load_id": str(loads[str(bad)])
    }
    with database.admin() as admin:
        waiting = admin.execute(
            "SELECT kind, count(*), count(*) FILTER (WHERE attempts = 0 AND done_at IS NULL "
            "AND failed_at IS NULL) FROM core.job WHERE workspace_id = %s "
            "AND kind IN ('analyse', 'alert_check', 'notify') GROUP BY kind ORDER BY kind",
            (feed.workspace,),
        ).fetchall()
    assert len(waiting) == 3
    assert all(each[1] == each[2] for each in waiting)


# QA for the score's stored parts and for the notify, alert_check, rollup and analyse hand-overs of a load.
