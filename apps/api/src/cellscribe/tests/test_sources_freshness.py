from datetime import UTC, datetime, timedelta
from uuid import uuid4

from cellscribe.modules.intake.schemas import FailureCode
from cellscribe.modules.intake.sources.last_test import parse_last_test
from cellscribe.modules.intake.sources.state import last_file_state, stale_mark
from cellscribe.modules.intake.texts import failure_text

NOW = datetime(2026, 12, 11, 12, 0, tzinfo=UTC)
TEST = {
    "id": str(uuid4()),
    "draft": False,
    "state": "passed",
    "step": None,
    "started_at": "2026-12-11T06:40:00Z",
    "finished_at": "2026-12-11T06:40:20Z",
    "file_name": "KPI.xlsx",
    "columns_found": 16,
    "columns_mapped": 16,
    "rows_read": 100,
    "rows_rejected": 0,
    "cells": 5,
    "days": {"first": "2026-12-10", "last": "2026-12-10"},
    "reason": None,
}


def test_a_loaded_file_is_partial_only_when_columns_were_left_unmapped() -> None:
    assert last_file_state("loaded", 2) == "partial"
    assert [last_file_state("loaded", 0), last_file_state("loaded", None)] == ["loaded", "loaded"]
    assert last_file_state("failed", 2) == "failed"


def test_data_is_stale_only_past_the_limit() -> None:
    inside, outside = NOW - timedelta(hours=26), NOW - timedelta(hours=26, minutes=1)
    assert stale_mark(inside, "06:00", 26, NOW) is None
    assert stale_mark(None, None, 26, NOW) is None
    mark = stale_mark(outside, "06:00", 26, NOW)
    assert mark is not None
    assert (mark.last_file_at, mark.usual_at) == (outside, "06:00")
    assert stale_mark(NOW - timedelta(hours=30), None, 48, NOW) is None


def test_a_stored_test_is_read_back_and_damaged_json_is_none() -> None:
    found = parse_last_test(TEST)
    assert found is not None
    assert (found.state, found.columns_mapped) == ("passed", 16)
    assert parse_last_test({**TEST, "state": "odd"}) is None
    assert parse_last_test({"state": "passed"}) is None
    assert parse_last_test(None) is None


def test_the_unrecognised_columns_text_is_e3s() -> None:
    code: FailureCode = "format_not_recognised"
    assert failure_text(code, None, None) == "CellScribe doesn't recognise this file's columns."


# The sources' stale and partial marks, the stored last test and the new failure text.
