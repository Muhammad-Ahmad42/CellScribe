from datetime import date
from pathlib import Path
from uuid import UUID

import pytest

from cellscribe.modules.normalisation.service import fact_sources, kpi_impacts
from cellscribe.tests.integration.baseline_tools import add_kpi
from cellscribe.tests.integration.harness import Admin, Database
from cellscribe.tests.integration.job_tools import new_workspace
from cellscribe.tests.integration.loads_tools import within
from cellscribe.tests.integration.norm_tools import csv_of, days_ago, load_file, load_of, new_feed, text_day

pytestmark = pytest.mark.integration
AVAILABILITY = "Date,Cell Name,Cell Availability (%)"
THROUGHPUT = "Date,Cell Name,DL User Throughput (Mbps)"


def line(day: int, cell: str, *values: str) -> str:
    return ",".join([text_day(days_ago(day)), cell, *values])


def cell_id(admin: Admin, workspace: UUID, name: str) -> int:
    row = admin.execute("SELECT id FROM net.cell WHERE workspace_id = %s AND name = %s", (workspace, name))
    found = row.fetchone()
    assert found is not None
    return int(str(found[0]))


def file_name(admin: Admin, file_id: UUID) -> str:
    row = admin.execute("SELECT name FROM intake.file WHERE id = %s", (file_id,)).fetchone()
    assert row is not None
    return str(row[0])


def slot_of(admin: Admin, file_id: UUID) -> int:
    slots = load_of(admin, file_id)[7]
    assert isinstance(slots, list)
    return int(slots[0])


def test_norm_fact_sources_name_the_load_file_and_row_of_each_slot(
    database: Database, tmp_path: Path
) -> None:
    feed = new_feed(database, tmp_path)
    other = new_feed(database, tmp_path, feed.workspace, "mailbox")
    first = load_file(
        database, feed, csv_of(line(1, "NR_1", "99"), line(1, "NR_2", "98"), header=AVAILABILITY)
    )
    second = load_file(database, other, csv_of(line(1, "NR_2", "40.5"), header=THROUGHPUT))
    with database.admin() as admin:
        cells = [cell_id(admin, feed.workspace, "NR_1"), cell_id(admin, feed.workspace, "NR_2")]
        slots = [slot_of(admin, first), slot_of(admin, second)]
        loads = [load_of(admin, first)[0], load_of(admin, second)[0]]
        names = [file_name(admin, first), file_name(admin, second)]
    found = within(database, feed.workspace, lambda s: fact_sources(s, days_ago(1), cells, slots))
    assert set(found) == {(cells[0], slots[0]), (cells[1], slots[0]), (cells[1], slots[1])}
    one = found[(cells[0], slots[0])]
    assert (one.load_id, one.file_name, one.file_row, one.day) == (loads[0], names[0], 2, days_ago(1))
    assert found[(cells[1], slots[0])].file_row == 3
    assert (found[(cells[1], slots[1])].load_id, found[(cells[1], slots[1])].file_name) == (
        loads[1],
        names[1],
    )


def test_norm_fact_sources_follow_a_superseding_load(database: Database, tmp_path: Path) -> None:
    feed = new_feed(database, tmp_path)
    old = load_file(database, feed, csv_of(line(1, "NR_1", "90"), header=AVAILABILITY))
    new = load_file(database, feed, csv_of(line(1, "NR_2", "70"), line(1, "NR_1", "95"), header=AVAILABILITY))
    with database.admin() as admin:
        cell, slot = cell_id(admin, feed.workspace, "NR_1"), slot_of(admin, new)
        loads, name = load_of(admin, new)[0], file_name(admin, new)
        assert load_of(admin, old)[1] == "superseded"
    found = within(database, feed.workspace, lambda s: fact_sources(s, days_ago(1), [cell], [slot]))
    assert (found[(cell, slot)].load_id, found[(cell, slot)].file_name, found[(cell, slot)].file_row) == (
        loads,
        name,
        3,
    )


def test_norm_fact_sources_leave_out_a_day_nothing_was_loaded_for(database: Database, tmp_path: Path) -> None:
    feed = new_feed(database, tmp_path)
    file_id = load_file(database, feed, csv_of(line(1, "NR_1", "90"), header=AVAILABILITY))
    with database.admin() as admin:
        cell, slot = cell_id(admin, feed.workspace, "NR_1"), slot_of(admin, file_id)
    none = within(database, feed.workspace, lambda s: fact_sources(s, days_ago(5), [cell], [slot]))
    assert none == {}
    empty = within(database, feed.workspace, lambda s: fact_sources(s, date.today(), [], [slot]))
    assert empty == {}


def test_norm_fact_sources_stop_at_the_workspace(database: Database, tmp_path: Path) -> None:
    feed = new_feed(database, tmp_path)
    file_id = load_file(database, feed, csv_of(line(1, "NR_1", "90"), header=AVAILABILITY))
    with database.admin() as admin:
        cell, slot = cell_id(admin, feed.workspace, "NR_1"), slot_of(admin, file_id)
    stranger = new_workspace(database)
    assert within(database, stranger, lambda s: fact_sources(s, days_ago(1), [cell], [slot])) == {}


def test_norm_kpi_impacts_come_by_slot_and_leave_out_retired_kpis(database: Database) -> None:
    workspace = new_workspace(database)
    with database.admin() as admin:
        for slot, code in ((1, "a"), (2, "b"), (3, "c")):
            add_kpi(admin, workspace, slot, code)
        admin.execute(
            "UPDATE kpi.definition SET impact_unit = 'failed', attempt_noun = 'calls', user_note = 'Note', "
            "users_slot = 2 WHERE workspace_id = %s AND slot = 1",
            (workspace,),
        )
        admin.execute(
            "UPDATE kpi.definition SET impact_unit = 'drops' WHERE workspace_id = %s AND slot = 2",
            (workspace,),
        )
        admin.execute(
            "UPDATE kpi.definition SET retired_at = now() WHERE workspace_id = %s AND slot = 3", (workspace,)
        )
    found = within(database, workspace, kpi_impacts)
    assert sorted(found) == [1, 2]
    assert (found[1].impact_unit, found[1].attempt_noun, found[1].user_note, found[1].users_slot) == (
        "failed",
        "calls",
        "Note",
        2,
    )
    assert (found[2].impact_unit, found[2].attempt_noun, found[2].users_slot) == ("drops", "attempts", None)
    stranger = new_workspace(database)
    assert within(database, stranger, kpi_impacts) == {}


# Tests fact_sources (load, file and row of each fact, after a superseding load) and kpi_impacts.
