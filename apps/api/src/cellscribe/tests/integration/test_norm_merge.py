from datetime import UTC, datetime, time
from pathlib import Path
from typing import cast
from uuid import UUID

import pytest

from cellscribe.tests.integration.harness import Admin, Database
from cellscribe.tests.integration.norm_tools import (
    Feed,
    add_file,
    count_rows,
    csv_of,
    days_ago,
    file_outcome,
    load_file,
    load_of,
    new_feed,
    queue_load,
    run_jobs,
    text_day,
)

pytestmark = pytest.mark.integration
AVAILABILITY = "Date,Cell Name,Cell Availability (%)"
RRC = "Date,Cell Name,RRC Setup Success Rate (%),RRC Setup Successes,RRC Setup Attempts"
DROPS = "Date,Cell Name,Call Drop Rate (%),Call Drops,Call Attempts"
THROUGHPUT = "Date,Cell Name,DL User Throughput (Mbps)"


def line(day: int, cell: str, *values: str) -> str:
    return ",".join([text_day(days_ago(day)), cell, *values])


def cell_day(admin: Admin, workspace: UUID, cell: str, day: int) -> tuple[object, ...]:
    row = admin.execute(
        "SELECT d.val, d.num, d.den, d.flags, d.why, d.load_id, d.period_start FROM kpi.cell_day d "
        "JOIN net.cell c ON c.id = d.cell_id WHERE d.workspace_id = %s AND c.name = %s "
        "AND d.period_start = %s",
        (workspace, cell, datetime.combine(days_ago(day), time(0), tzinfo=UTC)),
    ).fetchone()
    assert row is not None
    return tuple(row)


def test_four_sources_merge_into_one_day_and_each_keeps_its_slots(database: Database, tmp_path: Path) -> None:
    first = new_feed(database, tmp_path)
    feeds = [first] + [new_feed(database, tmp_path, first.workspace, "mailbox") for _ in range(3)]
    files = [
        load_file(database, feeds[0], csv_of(line(1, "NR_1", "99"), header=AVAILABILITY)),
        load_file(database, feeds[1], csv_of(line(1, "NR_1", "98", "49", "50"), header=RRC)),
        load_file(database, feeds[2], csv_of(line(1, "NR_1", "2", "1", "50"), header=DROPS)),
        load_file(database, feeds[3], csv_of(line(1, "NR_1", "40.5"), header=THROUGHPUT)),
    ]
    with database.admin() as admin:
        assert [file_outcome(admin, each)[0] for each in files] == ["loaded"] * 4
        assert [load_of(admin, each)[1] for each in files] == ["loaded"] * 4
        found = cell_day(admin, first.workspace, "NR_1", 1)
        assert found[0] == [99.0, 98.0, 2.0, 40.5]
        assert found[1] == [None, 49.0, 1.0]
        assert found[2] == [None, 50.0, 50.0]
        assert found[5] == load_of(admin, files[3])[0]
        assert count_rows(admin, "cell_day", first.workspace) == 1
        assert count_rows(admin, "load_row", first.workspace) == 4


def feed_with_two(database: Database, tmp_path: Path) -> tuple[Feed, UUID]:
    feed = new_feed(database, tmp_path)
    first = load_file(
        database, feed, csv_of(line(1, "NR_1", "90"), line(1, "NR_2", "80"), header=AVAILABILITY)
    )
    return feed, first


def test_a_newer_load_over_the_same_days_and_slots_supersedes_the_older_one(
    database: Database, tmp_path: Path
) -> None:
    feed, first = feed_with_two(database, tmp_path)
    second = load_file(
        database, feed, csv_of(line(1, "NR_1", "95"), line(1, "NR_2", "85"), header=AVAILABILITY)
    )
    with database.admin() as admin:
        old, new = load_of(admin, first), load_of(admin, second)
        assert (old[1], new[1]) == ("superseded", "loaded")
        row = admin.execute("SELECT superseded_by FROM intake.load WHERE id = %s", (old[0],)).fetchone()
        assert row == (new[0],)
        found = cell_day(admin, feed.workspace, "NR_1", 1)
        assert found[0] == [95.0]
        assert found[3] == 4
        assert found[5] == new[0]


def test_a_load_is_not_superseded_while_a_day_is_not_covered(database: Database, tmp_path: Path) -> None:
    feed = new_feed(database, tmp_path)
    first = load_file(
        database, feed, csv_of(line(3, "NR_1", "90"), line(2, "NR_1", "91"), header=AVAILABILITY)
    )
    load_file(database, feed, csv_of(line(2, "NR_1", "96"), header=AVAILABILITY))
    with database.admin() as admin:
        assert load_of(admin, first)[1] == "loaded"
        assert cell_day(admin, feed.workspace, "NR_1", 2)[0] == [96.0]
        assert cell_day(admin, feed.workspace, "NR_1", 3)[0] == [90.0]


def test_a_replacement_clears_only_the_replaced_loads_slots_and_supersedes_it(
    database: Database, tmp_path: Path
) -> None:
    feed, first = feed_with_two(database, tmp_path)
    other = new_feed(database, tmp_path, feed.workspace, "mailbox")
    load_file(
        database,
        other,
        csv_of(line(1, "NR_1", "41", "7"), header="Date,Cell Name,DL User Throughput (Mbps),Call Drops"),
    )
    with database.admin() as admin:
        old = load_of(admin, first)
        file_id = add_file(admin, feed, csv_of(line(1, "NR_1", "97"), header=AVAILABILITY))
        admin.execute("UPDATE intake.file SET replaces_load_id = %s WHERE id = %s", (old[0], file_id))
    queue_load(database, feed, file_id)
    run_jobs(database, tmp_path)
    with database.admin() as admin:
        assert load_of(admin, first)[1] == "superseded"
        assert cast(list[float | None], cell_day(admin, feed.workspace, "NR_1", 1)[0])[0] == 97.0
        cleared = cell_day(admin, feed.workspace, "NR_2", 1)
        assert cleared[0] == [None]
        assert cleared[3] == 4


# Tests merging, superseding and clearing slots.
