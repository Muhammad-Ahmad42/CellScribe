from datetime import UTC, date, datetime, time
from pathlib import Path
from uuid import UUID
from zoneinfo import ZoneInfo

import pytest

from cellscribe.tests.integration.harness import Admin, Database
from cellscribe.tests.integration.job_tools import change_job
from cellscribe.tests.integration.norm_tools import (
    add_file,
    csv_of,
    days_ago,
    file_outcome,
    job_keys,
    load_file,
    load_of,
    new_feed,
    queue_load,
    run_jobs,
    text_day,
)

pytestmark = pytest.mark.integration
HEADER = (
    "Date,Cell Name,Cell Availability (%),RRC Setup Success Rate (%),RRC Setup Successes,RRC Setup Attempts"
)


def line(day: int, cell: str, *values: str) -> str:
    return ",".join([text_day(days_ago(day)), cell, *(values or ("99", "98", "98", "100"))])


def stamps(admin: Admin, workspace: UUID) -> list[datetime]:
    rows = admin.execute(
        "SELECT DISTINCT period_start FROM kpi.cell_day WHERE workspace_id = %s ORDER BY 1", (workspace,)
    ).fetchall()
    return [row[0] for row in rows if isinstance(row[0], datetime)]


def test_a_workspace_with_no_zone_row_stamps_days_at_midnight_utc(database: Database, tmp_path: Path) -> None:
    feed = new_feed(database, tmp_path)
    load_file(database, feed, csv_of(line(2, "NR_1"), header=HEADER))
    with database.admin() as admin:
        found = stamps(admin, feed.workspace)
    assert found == [datetime.combine(days_ago(2), time(0), tzinfo=UTC)]


def test_a_workspace_with_no_zone_row_stamps_days_in_its_time_zone(
    database: Database, tmp_path: Path
) -> None:
    feed = new_feed(database, tmp_path)
    with database.admin() as admin:
        admin.execute("UPDATE core.workspace SET time_zone = 'Asia/Karachi' WHERE id = %s", (feed.workspace,))
    load_file(database, feed, csv_of(line(2, "NR_1"), header=HEADER))
    with database.admin() as admin:
        found = stamps(admin, feed.workspace)
    midnight = datetime.combine(days_ago(2), time(0), tzinfo=ZoneInfo("Asia/Karachi"))
    assert found == [midnight.astimezone(UTC)]


def test_a_zone_change_applies_from_its_day_on_and_earlier_days_keep_their_stamp(
    database: Database, tmp_path: Path
) -> None:
    feed = new_feed(database, tmp_path)
    with database.admin() as admin:
        admin.execute(
            "INSERT INTO core.workspace_zone (workspace_id, time_zone, effective_on) "
            "VALUES (%s, 'Asia/Karachi', %s)",
            (feed.workspace, days_ago(2)),
        )
    load_file(database, feed, csv_of(line(3, "NR_1"), line(1, "NR_1"), header=HEADER))
    with database.admin() as admin:
        found = stamps(admin, feed.workspace)
    midnight = datetime.combine(days_ago(3), time(0), tzinfo=UTC)
    assert found[0] == midnight
    assert found[1].astimezone(UTC).hour == 19
    assert found[1].astimezone(UTC).date() == days_ago(2)


def parts_of(admin: Admin, workspace: UUID, day: date) -> tuple[int, dict[str, int]]:
    row = admin.execute(
        "SELECT score, parts FROM intake.source_health WHERE workspace_id = %s AND day = %s", (workspace, day)
    ).fetchone()
    assert row is not None
    parts = row[1]
    assert isinstance(parts, dict)
    return int(str(row[0])), parts


def test_health_counts_usable_cells_over_those_reported_the_week_before(
    database: Database, tmp_path: Path
) -> None:
    feed = new_feed(database, tmp_path)
    load_file(database, feed, csv_of(line(2, "NR_1"), line(2, "NR_2"), line(2, "NR_3"), header=HEADER))
    second = load_file(database, feed, csv_of(line(1, "NR_1"), line(1, "NR_2"), header=HEADER))
    with database.admin() as admin:
        assert parts_of(admin, feed.workspace, days_ago(2))[0] == 100
        score, parts = parts_of(admin, feed.workspace, days_ago(1))
        assert score == 67
        assert parts == {"expected": 3, "reported": 2, "usable": 2, "outage": 0, "incomplete": 0}
        found = load_of(admin, second)
        assert found[6] == 67
        keys = job_keys(admin, feed.workspace)
        assert f"notify:data_health_low:{days_ago(1)}" in keys
        assert f"notify:data_health_low:{days_ago(2)}" not in keys


def test_a_missing_figure_or_an_availability_below_the_alarm_is_not_usable(
    database: Database, tmp_path: Path
) -> None:
    feed = new_feed(database, tmp_path)
    load_file(database, feed, csv_of(line(3, "NR_1"), line(3, "NR_2"), line(3, "NR_3"), header=HEADER))
    with database.admin() as admin:
        admin.execute(
            "UPDATE kpi.definition SET alarm_at = 50 WHERE workspace_id = %s AND code = 'cell_availability'",
            (feed.workspace,),
        )
    rows = (line(2, "NR_1"), line(2, "NR_2", "10", "98", "98", "100"), line(2, "NR_3", "99", "", "", ""))
    file_id = load_file(database, feed, csv_of(*rows, header=HEADER))
    with database.admin() as admin:
        score, parts = parts_of(admin, feed.workspace, days_ago(2))
        assert (score, parts["usable"], parts["outage"], parts["incomplete"]) == (33, 1, 1, 1)
        flags = admin.execute(
            "SELECT c.name, d.flags FROM kpi.cell_day d JOIN net.cell c ON c.id = d.cell_id "
            "WHERE d.workspace_id = %s AND d.period_start = %s ORDER BY c.name",
            (feed.workspace, datetime.combine(days_ago(2), time(0), tzinfo=UTC)),
        ).fetchall()
        assert [tuple(each) for each in flags] == [("NR_1", 0), ("NR_2", 1), ("NR_3", 0)]
        stored = admin.execute(
            "SELECT health_parts FROM intake.load WHERE file_id = %s", (file_id,)
        ).fetchone()
        assert stored is not None
        assert isinstance(stored[0], dict)
        assert stored[0]["alarm"] == {"slot": 1, "level": 50.0}


def test_a_paused_source_defers_and_the_oldest_file_loads_first(database: Database, tmp_path: Path) -> None:
    feed = new_feed(database, tmp_path)
    with database.admin() as admin:
        newer = add_file(admin, feed, csv_of(line(1, "NR_1"), header=HEADER), "1 minute")
        older = add_file(admin, feed, csv_of(line(2, "NR_1"), header=HEADER), "2 minutes")
        admin.execute("UPDATE intake.source SET paused_at = now() WHERE id = %s", (feed.source,))
    job = queue_load(database, feed, newer)
    queue_load(database, feed, older)
    run_jobs(database, tmp_path)
    with database.admin() as admin:
        assert file_outcome(admin, newer)[0] == "checking"
        assert file_outcome(admin, older)[0] == "checking"
        assert admin.execute(
            "SELECT run_after > now() + interval '800 seconds' FROM core.job WHERE id = %s", (job,)
        ).fetchone() == (True,)
        admin.execute("UPDATE intake.source SET paused_at = NULL WHERE id = %s", (feed.source,))
    for each in (job, job + 1):
        change_job(database, each, "due")
    run_jobs(database, tmp_path)
    with database.admin() as admin:
        assert file_outcome(admin, older)[0] == "loaded"
        times = admin.execute(
            "SELECT file_id, finished_at FROM intake.load WHERE workspace_id = %s ORDER BY finished_at",
            (feed.workspace,),
        ).fetchall()
        assert times[0][0] == older
        assert len(times) <= 2


# Tests the data health scores and their parts.
