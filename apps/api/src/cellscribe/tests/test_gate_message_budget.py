import asyncio
import time

import pytest

from cellscribe.modules.intake.gate import message
from cellscribe.modules.intake.gate.message import MessageLimitError, parse_message_bounded


def _slow(raw: bytes) -> None:
    time.sleep(0.5)


def test_a_parse_past_its_time_budget_is_held_as_a_limit(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(message, "parse_message", _slow)
    with pytest.raises(MessageLimitError, match="time"):
        asyncio.run(parse_message_bounded(b"x", 0.05))


def test_the_event_loop_keeps_running_during_a_parse(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(message, "parse_message", _slow)

    async def run() -> int:
        ticks = 0
        task = asyncio.create_task(parse_message_bounded(b"x", 0.2))
        while not task.done():
            await asyncio.sleep(0.01)
            ticks += 1
        with pytest.raises(MessageLimitError):
            await task
        return ticks

    assert asyncio.run(run()) > 5


# Tests the time budget and the worker thread of the bounded message parse.
