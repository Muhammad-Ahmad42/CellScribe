import asyncio
import json
from uuid import uuid4

import pytest

from cellscribe.core.events.cursor import Cursor, parse_cursor
from cellscribe.core.events.frames import HEARTBEAT, OutboxRow, event_frame, reset_frame, retry_frame
from cellscribe.core.events.listener import supervise
from cellscribe.core.events.outbox import OutboxEvent, checked
from cellscribe.core.events.registry import RULES, EventType, stream_types
from cellscribe.core.events.subscription import Subscription
from cellscribe.tests.contract_text import OPENAPI


def contract_types() -> set[str]:
    text = (OPENAPI / "schemas" / "live-event-type.yaml").read_text(encoding="utf-8")
    inside = text.split("  enum:\n", 1)[1].split("  x-enum-descriptions:", 1)[0]
    return {line.strip()[2:] for line in inside.splitlines() if line.strip().startswith("- ")}


def test_the_registry_matches_the_contract_and_gives_every_type_a_rule() -> None:
    assert stream_types() == contract_types()
    assert set(RULES) == set(EventType)
    assert {kind for kind, rule in RULES.items() if rule.channel == "user"} == {
        EventType.NOTIFICATION_CREATED,
        EventType.NOTIFICATION_READ,
    }


def test_the_writer_refuses_a_wrong_resource_channel_or_content() -> None:
    person = uuid4()
    assert checked(OutboxEvent(EventType.JOB_PROGRESS, "job", "1838")).resource_id == "1838"
    assert checked(OutboxEvent(EventType.NOTIFICATION_CREATED, "notification", "n-1", user_id=person))
    bad = [
        OutboxEvent(EventType.JOB_PROGRESS, "approval", "1"),
        OutboxEvent(EventType.NOTIFICATION_READ, "notification", "n-1"),
        OutboxEvent(EventType.ISSUE_CREATED, "issue", "i-1", user_id=person),
        OutboxEvent(EventType.ISSUE_CREATED, "issue", "Cell NR_0412 dropped 4%"),
        OutboxEvent(EventType.ISSUE_CREATED, "issue", "i-1", version=-1),
    ]
    for event in bad:
        with pytest.raises(ValueError, match=r"\S"):
            checked(event)


@pytest.mark.parametrize(
    ("value", "found"),
    [
        ("1843:27", Cursor(1843, 27)),
        (" 1843:27 ", Cursor(1843, 27)),
        ("1843-27", None),
        ("0:27", None),
        ("1843:0", None),
        ("99999999999999999999:1", None),
        ("abc", None),
        ("", None),
        (None, None),
    ],
)
def test_message_ids_parse_only_in_the_contract_form(value: str | None, found: Cursor | None) -> None:
    assert parse_cursor(value) == found


def test_cursors_order_by_transaction_then_row() -> None:
    assert Cursor(5, 900) < Cursor(6, 1) < Cursor(6, 2)
    assert Cursor(1843, 27).text() == "1843:27"


def test_frames_carry_an_id_one_data_line_and_no_event_line() -> None:
    row = OutboxRow(Cursor(1843, 27), None, "job.progress", "job", "1838", 3)
    frame = event_frame(row).decode()
    lines = frame.split("\n")
    assert lines[0] == "id: 1843:27"
    assert json.loads(lines[1].removeprefix("data: ")) == {
        "type": "job.progress",
        "resource_type": "job",
        "resource_id": "1838",
        "version": "3",
    }
    assert frame.endswith("\n\n")
    assert "event:" not in frame
    reset = reset_frame().decode()
    assert reset.startswith("id:\n")
    assert json.loads(reset.split("data: ")[1])["type"] == "reset"
    assert HEARTBEAT.startswith(b":")
    assert retry_frame(3000) == b"retry: 3000\n\n"


def test_a_full_queue_drops_its_subscriber_and_marks_the_end() -> None:
    person = uuid4()
    subscription = Subscription(uuid4(), person, size=2)
    row = OutboxRow(Cursor(1, 1), None, "job.progress", "job", "1", None)
    mine = OutboxRow(Cursor(1, 2), person, "notification.read", "notification", "n", None)
    theirs = OutboxRow(Cursor(1, 3), uuid4(), "notification.read", "notification", "n", None)
    assert [subscription.wants(found) for found in (row, mine, theirs)] == [True, True, False]
    assert [subscription.offer(row), subscription.offer(row)] == [True, True]
    assert not subscription.offer(row)
    assert subscription.ended == "dropped"
    assert not subscription.offer(row)


def test_a_task_that_dies_is_restarted() -> None:
    calls: list[int] = []

    async def fragile() -> None:
        calls.append(1)
        if len(calls) == 1:
            raise RuntimeError("first run fails")
        await asyncio.Event().wait()

    async def scenario() -> None:
        task = asyncio.create_task(supervise("probe", fragile, 0.01))
        await asyncio.sleep(0.2)
        assert not task.done()
        task.cancel()

    asyncio.run(scenario())
    assert len(calls) == 2


# Unit tests of the events core: the registry against the contract, the writer's rules, IDs, frames, queues.
