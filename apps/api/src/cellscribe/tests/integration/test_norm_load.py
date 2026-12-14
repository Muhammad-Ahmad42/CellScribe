from collections.abc import Awaitable, Callable
from pathlib import Path

import pytest

from cellscribe.core.ids import uuid7
from cellscribe.modules.normalisation import write_repository
from cellscribe.tests.integration.harness import Database
from cellscribe.tests.integration.norm_tools import (
    count_rows,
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


def row(day: int, cell: str, *values: str) -> str:
    return ",".join([text_day(days_ago(day)), cell, *values])


GOOD = (
    row(1, "NR_1", "99.5", "98.0", "98", "100", "40.5"),
    row(1, "NR_2", "99.1", "97.0", "97", "100", "38"),
)


def test_a_good_file_loads_every_row_and_hands_the_day_on(database: Database, tmp_path: Path) -> None:
    feed = new_feed(database, tmp_path)
    file_id = load_file(database, feed, csv_of(*GOOD))
    with database.admin() as admin:
        assert file_outcome(admin, file_id) == ("loaded", None)
        found = load_of(admin, file_id)
        assert (found[1], found[3], found[4], found[5], found[6]) == ("loaded", 2, 2, 0, 100)
        assert found[7] == [1, 2, 3]
        assert count_rows(admin, "cell_day", feed.workspace) == 2
        assert count_rows(admin, "load_row", feed.workspace) == 2
        assert count_rows(admin, "cell", feed.workspace) == 2
        assert count_rows(admin, "source_health", feed.workspace) == 1
        keys = job_keys(admin, feed.workspace)
        assert {f"analyse:{found[0]}", f"rollup:{found[0]}", f"alert_check:{days_ago(1)}"} <= keys
        assert not any(key.startswith("notify:") for key in keys)
        actions = admin.execute(
            "SELECT action FROM audit.event WHERE workspace_id = %s AND action = 'file.loaded'",
            (feed.workspace,),
        ).fetchall()
        assert len(actions) == 1


def test_the_facts_hold_the_values_by_slot_and_a_missing_value_with_its_reason(
    database: Database, tmp_path: Path
) -> None:
    feed = new_feed(database, tmp_path)
    load_file(
        database,
        feed,
        csv_of(row(1, "NR_1", "99.5", "98.0", "98", "100", "40.5"), row(1, "NR_2", "/0", "NIL", "", "", "x")),
    )
    with database.admin() as admin:
        rows = admin.execute(
            "SELECT c.name, d.val, d.why, d.flags FROM kpi.cell_day d JOIN net.cell c ON c.id = d.cell_id "
            "WHERE d.workspace_id = %s ORDER BY c.name",
            (feed.workspace,),
        ).fetchall()
    assert rows[0][1] == [99.5, 98.0, 40.5]
    assert rows[0][2] is None
    assert rows[0][3] == 0
    assert rows[1][1] == [None, None, None]
    assert rows[1][2] == [1, 2, 4]
    assert rows[1][3] == 1


def test_a_rejected_row_fails_the_whole_file_and_writes_no_fact(database: Database, tmp_path: Path) -> None:
    feed = new_feed(database, tmp_path)
    bad = ("not a date,NR_9,1,1,1,1,1", row(1, "", "1", "1", "1", "1", "1"), *GOOD)
    file_id = load_file(database, feed, csv_of(*bad))
    with database.admin() as admin:
        assert file_outcome(admin, file_id) == ("failed", "rows_rejected")
        found = load_of(admin, file_id)
        assert (found[1], found[2], found[3], found[4], found[5]) == ("failed", "rows_rejected", 4, 0, 2)
        assert count_rows(admin, "cell_day", feed.workspace) == 0
        assert count_rows(admin, "cell", feed.workspace) == 0
        assert count_rows(admin, "reject", feed.workspace) == 2
        keys = job_keys(admin, feed.workspace)
        assert {f"analyse:{found[0]}", f"notify:parse_failed:{found[0]}"} <= keys
        assert not any(key.startswith("rollup:") for key in keys)


def test_a_date_in_the_future_or_too_old_is_rejected(database: Database, tmp_path: Path) -> None:
    feed = new_feed(database, tmp_path)
    ahead = ",".join([text_day(days_ago(-2)), "NR_1", "1", "1", "1", "1", "1"])
    old = ",".join([text_day(days_ago(400)), "NR_1", "1", "1", "1", "1", "1"])
    file_id = load_file(database, feed, csv_of(ahead, old))
    with database.admin() as admin:
        assert file_outcome(admin, file_id) == ("failed", "rows_rejected")
        codes = admin.execute(
            "SELECT reason_code FROM intake.reject WHERE workspace_id = %s", (feed.workspace,)
        )
        assert {str(each[0]) for each in codes.fetchall()} == {"outside_period"}


def test_a_file_the_map_cannot_read_fails_as_not_recognised(database: Database, tmp_path: Path) -> None:
    feed = new_feed(database, tmp_path)
    file_id = load_file(database, feed, b"a,b\n1,2\n")
    with database.admin() as admin:
        assert file_outcome(admin, file_id) == ("failed", "format_not_recognised")
        assert load_of(admin, file_id)[1] == "failed"
        assert any(key.startswith("notify:parse_failed:") for key in job_keys(admin, feed.workspace))


def test_a_job_run_again_never_writes_twice(database: Database, tmp_path: Path) -> None:
    feed = new_feed(database, tmp_path)
    file_id = load_file(database, feed, csv_of(*GOOD))
    queue_load(database, feed, file_id, uuid7())
    assert run_jobs(database, tmp_path) >= 1
    with database.admin() as admin:
        assert count_rows(admin, "cell_day", feed.workspace) == 2
        assert count_rows(admin, "load_row", feed.workspace) == 2
        assert admin.execute(
            "SELECT count(*) FROM intake.load WHERE file_id = %s", (file_id,)
        ).fetchone() == (1,)


def test_a_failure_in_the_middle_of_a_file_leaves_no_fact_and_the_file_failed(
    database: Database, tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    calls = {"n": 0}
    original: Callable[..., Awaitable[None]] = write_repository.insert_load_rows

    async def broken(*args: object, **kwargs: object) -> None:
        calls["n"] += 1
        if calls["n"] == 2:
            raise RuntimeError("the second chunk failed")
        await original(*args, **kwargs)

    monkeypatch.setattr(write_repository, "CHUNK_ROWS", 1)
    monkeypatch.setattr(write_repository, "insert_load_rows", broken)
    feed = new_feed(database, tmp_path)
    file_id = load_file(database, feed, csv_of(*GOOD))
    with database.admin() as admin:
        assert file_outcome(admin, file_id) == ("failed", "attempts_exhausted")
        assert count_rows(admin, "cell_day", feed.workspace) == 0
        assert count_rows(admin, "load_row", feed.workspace) == 0
        assert count_rows(admin, "cell", feed.workspace) == 0
        assert load_of(admin, file_id)[1] == "failed"
        assert any(key.startswith("notify:parse_failed:") for key in job_keys(admin, feed.workspace))


# Tests the load job end to end.
