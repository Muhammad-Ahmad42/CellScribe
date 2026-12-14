import base64
import json
from datetime import UTC, datetime, time
from uuid import uuid4
from zoneinfo import ZoneInfo

import pytest
from pydantic import ValidationError

from cellscribe.core.problems import ProblemError
from cellscribe.modules.intake.sources.actions import actions_for
from cellscribe.modules.intake.sources.cursor import decode_position
from cellscribe.modules.intake.sources.schemas import SourceUpdate
from cellscribe.modules.intake.sources.state import Facts, is_late, source_state

KARACHI = ZoneInfo("Asia/Karachi")


def facts(**over: object) -> Facts:
    base: dict[str, object] = {
        "kind": "mailbox",
        "paused": False,
        "mailbox_state": "connected",
        "usual_arrival": time(8, 0),
        "last_state": "loaded",
        "last_received_at": datetime(2026, 12, 9, 3, 0, tzinfo=UTC),
    }
    return Facts(**{**base, **over})  # type: ignore[arg-type]


def cursor(body: dict[str, object]) -> str:
    return base64.urlsafe_b64encode(json.dumps(body).encode()).decode().rstrip("=")


def test_sources_late_across_the_utc_date_line() -> None:
    now = datetime(2026, 12, 10, 20, 0, tzinfo=UTC)
    assert source_state(facts(usual_arrival=time(0, 30)), now, KARACHI) == "late"
    assert source_state(facts(usual_arrival=time(2, 0)), now, KARACHI) == "receiving"


def test_sources_late_needs_the_thirty_minute_grace_exactly() -> None:
    last = datetime(2026, 12, 9, 3, 0, tzinfo=UTC)
    due_utc = datetime(2026, 12, 10, 3, 0, tzinfo=UTC)
    assert not is_late(time(8, 0), last, datetime(2026, 12, 10, 3, 29, tzinfo=UTC), KARACHI)
    assert is_late(time(8, 0), last, datetime(2026, 12, 10, 3, 30, tzinfo=UTC), KARACHI)
    assert not is_late(time(8, 0), due_utc, datetime(2026, 12, 10, 5, 0, tzinfo=UTC), KARACHI)


def test_sources_the_order_of_states_puts_paused_over_failing_over_late() -> None:
    now = datetime(2026, 12, 10, 8, 0, tzinfo=UTC)
    assert source_state(facts(paused=True, last_state="failed"), now, KARACHI) == "paused"
    assert source_state(facts(last_state="failed"), now, KARACHI) == "failing"
    assert source_state(facts(mailbox_state="disconnected", paused=True), now, KARACHI) == "disconnected"
    assert source_state(facts(last_state=None, last_received_at=None), now, KARACHI) == "waiting"


def test_sources_an_upload_is_ready_and_never_late() -> None:
    now = datetime(2026, 12, 10, 20, 0, tzinfo=UTC)
    assert source_state(facts(kind="upload", usual_arrival=time(0, 30)), now, KARACHI) == "ready"


def test_sources_a_spring_forward_gap_does_not_raise() -> None:
    zone = ZoneInfo("America/New_York")
    now = datetime(2026, 3, 8, 12, 0, tzinfo=UTC)
    assert isinstance(is_late(time(2, 30), datetime(2026, 3, 7, 12, 0, tzinfo=UTC), now, zone), bool)


@pytest.mark.parametrize(
    "body",
    [
        {"rank": 2, "at": "2026-12-10T00:00:00+00:00", "id": str(uuid4())},
        {"rank": 0, "at": "2026-12-10T00:00:00", "id": str(uuid4())},
        {"rank": 0, "at": "x", "id": str(uuid4())},
        {"rank": 0, "at": "2026-12-10T00:00:00+00:00", "id": "no"},
        {"rank": 0, "at": "2026-12-10T00:00:00+00:00", "id": str(uuid4()), "extra": 1},
    ],
)
def test_sources_a_forged_cursor_is_refused(body: dict[str, object]) -> None:
    with pytest.raises(ProblemError):
        decode_position(cursor(body))


@pytest.mark.parametrize("raw", ["%%%", "e30", "W10", "bnVsbA", "MQ"])
def test_sources_a_malformed_cursor_is_refused(raw: str) -> None:
    with pytest.raises(ProblemError):
        decode_position(raw)


def test_sources_a_null_paused_is_refused() -> None:
    with pytest.raises(ValidationError):
        SourceUpdate.model_validate({"paused": None})


def test_sources_a_text_paused_is_refused() -> None:
    with pytest.raises(ValidationError):
        SourceUpdate.model_validate({"paused": "yes"})


def test_sources_the_update_body_follows_the_contract() -> None:
    with pytest.raises(ValidationError):
        SourceUpdate.model_validate({"paused": True, "name": "x"})
    assert SourceUpdate.model_validate({"usual_arrival": None}).usual_arrival is None


def test_sources_a_manager_sees_every_action_withheld_with_roles() -> None:
    allowed, held = actions_for("mailbox", False, True, False)
    assert allowed == []
    assert {w.code for w in held} == {"missing_capability"}
    assert all(w.required_roles for w in held)


# Extra unit checks of the sources rules: date line, grace, order of states, cursor and body validation.
