from dataclasses import replace
from datetime import UTC, datetime, time
from typing import Any
from uuid import uuid4
from zoneinfo import ZoneInfo

import pytest

from cellscribe.core.problems import ProblemError
from cellscribe.modules.intake.sources.actions import actions_for
from cellscribe.modules.intake.sources.cursor import Position, decode_position, encode_position
from cellscribe.modules.intake.sources.state import Facts, is_late, last_file_state, source_state

KARACHI = ZoneInfo("Asia/Karachi")
EIGHT = time(8, 0)


def at(hour: int, minute: int = 0, day: int = 18) -> datetime:
    return datetime(2026, 11, day, hour, minute, tzinfo=KARACHI).astimezone(UTC)


BASE = Facts("mailbox", False, "connected", EIGHT, "loaded", at(8, 5, 17))


def facts(**changes: Any) -> Facts:
    return replace(BASE, **changes)


def test_a_source_due_at_eight_is_late_at_nine_and_not_at_seven_in_its_zone() -> None:
    assert source_state(facts(), at(9), KARACHI) == "late"
    assert source_state(facts(), at(7), KARACHI) == "receiving"


def test_late_starts_thirty_minutes_after_the_usual_time() -> None:
    assert not is_late(EIGHT, at(8, 5, 17), at(8, 29), KARACHI)
    assert is_late(EIGHT, at(8, 5, 17), at(8, 30), KARACHI)


def test_a_file_that_came_today_after_the_due_time_is_not_late() -> None:
    assert not is_late(EIGHT, at(8, 10), at(9), KARACHI)


def test_the_zone_decides_the_day_across_the_utc_date_line() -> None:
    now = datetime(2026, 11, 17, 21, 0, tzinfo=UTC)
    assert now.astimezone(KARACHI).day == 18
    assert is_late(time(1, 0), datetime(2026, 11, 17, 3, 0, tzinfo=UTC), now, KARACHI)
    assert not is_late(time(1, 0), datetime(2026, 11, 17, 3, 0, tzinfo=UTC), now, ZoneInfo("UTC"))


def test_with_no_usual_arrival_a_source_is_never_late() -> None:
    assert source_state(facts(usual_arrival=None), at(23), KARACHI) == "receiving"


@pytest.mark.parametrize(
    ("changes", "expected"),
    [
        ({"paused": True}, "paused"),
        ({"mailbox_state": "disconnected", "paused": True}, "disconnected"),
        ({"last_state": "failed"}, "failing"),
        ({"last_state": None, "last_received_at": None}, "waiting"),
        ({"kind": "upload", "mailbox_state": None}, "ready"),
        ({"kind": "upload", "mailbox_state": None, "last_state": None, "last_received_at": None}, "waiting"),
        ({"kind": "upload", "mailbox_state": None, "last_state": "failed"}, "failing"),
    ],
)
def test_each_state(changes: dict[str, object], expected: str) -> None:
    assert source_state(facts(**changes), at(7), KARACHI) == expected


def test_uploads_are_never_late() -> None:
    assert source_state(facts(kind="upload", mailbox_state=None), at(23), KARACHI) == "ready"


@pytest.mark.parametrize(
    ("file_state", "rejected", "expected"),
    [
        ("received", None, "checking"),
        ("loading", None, "checking"),
        ("loaded", 0, "loaded"),
        ("loaded", 3, "partial"),
        ("failed", None, "failed"),
        ("infected", None, "failed"),
    ],
)
def test_the_last_file_state(file_state: str, rejected: int | None, expected: str) -> None:
    assert last_file_state(file_state, rejected) == expected


def test_a_viewer_gets_every_action_withheld_with_the_roles_that_may() -> None:
    allowed, withheld = actions_for("mailbox", False, True, False)
    assert allowed == []
    assert [item.action for item in withheld] == ["test", "pause", "set_usual_arrival"]
    assert {item.code for item in withheld} == {"missing_capability"}
    assert withheld[0].required_roles == ["Workspace admin"]


def test_an_admin_with_no_file_cannot_test_yet() -> None:
    allowed, withheld = actions_for("mailbox", False, False, True)
    assert allowed == ["pause", "set_usual_arrival"]
    assert [(item.action, item.code) for item in withheld] == [("test", "nothing_arrived")]


def test_a_paused_mailbox_offers_resume_and_uploads_offer_only_a_test() -> None:
    assert actions_for("mailbox", True, True, True)[0] == ["test", "resume", "set_usual_arrival"]
    assert actions_for("upload", False, True, True)[0] == ["test"]


def test_a_cursor_round_trips_and_a_forged_one_is_refused() -> None:
    position = Position(1, datetime(2026, 11, 18, 5, 0, tzinfo=UTC), uuid4())
    assert decode_position(encode_position(position)) == position
    assert decode_position(None) is None
    for bad in ("x", "e30", encode_position(position)[:-4]):
        with pytest.raises(ProblemError):
            decode_position(bad)


# Source state, actions and cursor rules: late in the workspace zone, the withheld reasons, the keyset cursor.
