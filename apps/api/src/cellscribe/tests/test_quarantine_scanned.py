from datetime import UTC, datetime
from uuid import uuid4

from cellscribe.modules.intake.quarantine.repository import AttachmentRow, HoldRow
from cellscribe.modules.intake.quarantine.scanned import is_unscanned


def _hold(*reasons: str) -> HoldRow:
    return HoldRow(
        uuid4(),
        uuid4(),
        "gate",
        list(reasons),
        datetime.now(UTC),
        None,
        None,
        "a@b.example",
        None,
        None,
        datetime.now(UTC),
        None,
        "raw",
        None,
        None,
        None,
        0,
    )


def _file(scan: str = "clean", verdict: str | None = "allowed") -> AttachmentRow:
    return AttachmentRow("a.csv", "text/csv", 1, scan, verdict, None, None)


def test_a_fully_scanned_message_is_not_flagged() -> None:
    assert not is_unscanned(_hold("sender_not_allowed"), [_file()])


def test_an_unscanned_or_not_checked_file_is_flagged() -> None:
    assert is_unscanned(_hold(), [_file(scan="not_scanned")])
    assert is_unscanned(_hold(), [_file(verdict="not_checked")])


def test_scan_unavailable_and_a_message_limit_hold_without_files_are_flagged() -> None:
    assert is_unscanned(_hold("scan_unavailable"), [])
    assert is_unscanned(_hold("archive_limits"), [])
    assert not is_unscanned(_hold("archive_limits"), [_file(verdict="archive_limits")])


# Unit tests for the rule that withholds release of a message that was never fully scanned.
