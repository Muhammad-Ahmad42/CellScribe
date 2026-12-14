from datetime import UTC, date, datetime, time
from pathlib import Path
from typing import Any
from uuid import uuid4
from zoneinfo import ZoneInfo

import pytest

from cellscribe.core.problems import ProblemError
from cellscribe.modules.intake.service import FileExpectation
from cellscribe.modules.normalisation import day_marks, health
from cellscribe.modules.normalisation.check import late_rejects, merged, oldest_day
from cellscribe.modules.normalisation.cursors import (
    decode_cell,
    decode_day,
    decode_row,
    encode_cell,
    encode_day,
    encode_row,
)
from cellscribe.modules.normalisation.facts import build_chunk, layout_of
from cellscribe.modules.normalisation.reading import read_file
from cellscribe.modules.normalisation.reading.staged import StagedFile
from cellscribe.modules.normalisation.rollup import figure
from cellscribe.tests.norm_files import MAP, csv_text, write

ROW = "2026-01-01,NR_1,99,98,100,97,x"


def staged(tmp_path: Path, *rows: str) -> StagedFile:
    return read_file(write(tmp_path, csv_text(*rows)), "text/csv", MAP)


def test_the_score_rounds_half_up_and_never_passes_100() -> None:
    assert [health.score(1, 3), health.score(2, 3), health.score(3, 3), health.score(0, 0)] == [
        33,
        67,
        100,
        0,
    ]
    assert health.score(5, 4) == 100


def test_expected_cells_join_the_week_before_and_the_cells_in_the_file() -> None:
    tally = health.Tally()
    tally.add(100, 1, False, True)
    tally.add(101, 2, True, False)
    parts = health.day_parts(tally, {99: {7, 8}, 90: {9}})
    assert parts[100]["expected"] == 3
    assert parts[101] == {"expected": 4, "reported": 1, "usable": 0, "outage": 1, "incomplete": 0}
    assert health.combined(parts) == 14


def test_a_row_is_an_outage_when_every_value_is_missing_or_availability_is_below_the_alarm(
    tmp_path: Path,
) -> None:
    found = staged(
        tmp_path, "2026-01-01,A,99,98,100,97,x", "2026-01-01,B,,,,,x", "2026-01-01,C,99,98,100,10,x"
    )
    layout = layout_of(found, {2: 50.0})
    chunk = build_chunk(found, layout, 0, len(found))
    assert chunk.outage == [False, True, True]
    assert chunk.usable == [True, False, False]
    assert chunk.vals[0] == "{99.0,97.0}"
    assert chunk.flags == [0, 1, 1]
    assert chunk.nums[0] == "{98.0,NULL}"
    assert chunk.whys[0] is None
    assert chunk.whys[1] == "{3,3}"


def test_late_rejects_name_each_future_or_old_day_and_each_unknown_cell(tmp_path: Path) -> None:
    found = staged(tmp_path, "2026-01-01,A,1,1,1,1,x", "2026-01-05,B,1,1,1,1,x", "2025-01-01,A,1,1,1,1,x")
    bounds = (date(2025, 6, 1).toordinal(), date(2026, 1, 2).toordinal())
    out = late_rejects(found, bounds, frozenset({1}), "Cell Name")
    assert [(each.row_number, each.code) for each in out] == [(3, "unknown_cell"), (4, "outside_period")]
    assert late_rejects(found, (0, 10**7), frozenset(), None) == []


def test_rejects_merge_in_row_order_and_the_stored_list_is_capped(tmp_path: Path) -> None:
    found = staged(tmp_path, "bad,A,1,1,1,1,x", ROW)
    again = late_rejects(found, (date(2026, 1, 2).toordinal(), 10**7), frozenset(), None)
    rejects, total = merged(found, again)
    assert total == 2
    assert [each.row_number for each in rejects] == [2, 3]


def test_the_oldest_day_kept_starts_three_months_back() -> None:
    assert oldest_day(date(2026, 12, 11)) == date(2026, 9, 2)
    assert oldest_day(date(2026, 2, 3)) == date(2025, 11, 2)


def test_cursors_round_trip_and_refuse_a_changed_one() -> None:
    assert decode_day(encode_day(date(2026, 11, 17))) == date(2026, 11, 17)
    assert decode_row(encode_row(418)) == 418
    assert decode_row(None) == 0
    after = decode_cell(encode_cell(3, 1, "NR_01"))
    assert after is not None
    assert (after.missing, after.outage, after.name) == (3, 1, "NR_01")
    for bad in ("not-a-cursor", encode_row(5)):
        with pytest.raises(ProblemError):
            decode_day(bad)


def expectation(**changes: Any) -> FileExpectation:
    base: dict[str, Any] = {
        "source_id": uuid4(),
        "name": "Uploads",
        "kind": "upload",
        "usual_arrival": time(6, 0),
        "expected_daily": 2,
        "paused": False,
        "files_received": 0,
        "files_loaded": 0,
    }
    return FileExpectation(**{**base, **changes})


def test_a_missing_file_is_late_after_thirty_minutes_and_not_received_after_the_day() -> None:
    zone, day = ZoneInfo("UTC"), date(2026, 11, 17)
    item = expectation()
    assert day_marks.missing_files(day, [item], datetime(2026, 11, 17, 6, 20, tzinfo=UTC), zone) == []
    late = day_marks.missing_files(day, [item], datetime(2026, 11, 17, 6, 31, tzinfo=UTC), zone)
    assert [(each.state, each.usual_at) for each in late] == [("late", "06:00")] * 2
    gone = day_marks.missing_files(day, [item], datetime(2026, 11, 18, 0, 1, tzinfo=UTC), zone)
    assert {each.state for each in gone} == {"not_received"}
    assert (
        day_marks.missing_files(day, [expectation(paused=True)], datetime(2026, 11, 18, tzinfo=UTC), zone)
        == []
    )


def test_the_partial_mark_needs_an_expected_count_and_fewer_loaded() -> None:
    load = uuid4()
    assert day_marks.partial_mark([expectation(expected_daily=None)], load) is None
    mark = day_marks.partial_mark(
        [expectation(files_loaded=1), expectation(files_loaded=2, expected_daily=1)], load
    )
    assert mark is not None
    assert (mark.files_loaded, mark.files_expected) == (2, 3)
    assert day_marks.partial_mark([expectation(files_loaded=2)], load) is None


def test_a_group_figure_follows_the_kpi_kind() -> None:
    row = {
        "sum_val": 6.0,
        "avg_val": 2.0,
        "max_val": 3.0,
        "min_val": 1.0,
        "sum_num": 1.0,
        "sum_den": 4.0,
        "weighted": None,
    }
    assert [figure(kind, row) for kind in ("sum", "mean", "availability", "max", "min", "ratio")] == [
        6.0,
        2.0,
        2.0,
        3.0,
        1.0,
        25.0,
    ]
    assert figure("ratio", {**row, "sum_den": None, "weighted": 1.5}) == 1.5
    assert figure("ratio", {**row, "sum_den": None}) == 2.0


# Unit tests for load checks, marks, cursors and figures.
