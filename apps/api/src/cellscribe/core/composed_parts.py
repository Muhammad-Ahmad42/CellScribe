import asyncio
import logging
from collections.abc import Awaitable, Callable
from dataclasses import dataclass
from datetime import UTC, datetime
from typing import Literal

PART_SECONDS = 2.0
PartStatus = Literal["ok", "unavailable"]
logger = logging.getLogger("cellscribe.composed_parts")


@dataclass(frozen=True)
class Part[T]:
    status: PartStatus
    value: T | None
    checked_at: datetime
    trace_id: str | None


def unavailable[T](trace_id: str) -> Part[T]:
    return Part("unavailable", None, datetime.now(UTC), trace_id)


async def compose_part[T](
    name: str, read: Callable[[], Awaitable[T]], trace_id: str, seconds: float = PART_SECONDS
) -> Part[T]:
    try:
        value = await asyncio.wait_for(read(), timeout=seconds)
    except TimeoutError:
        logger.warning("composed part %s took over %s s, trace %s", name, seconds, trace_id)
        return unavailable(trace_id)
    except Exception as error:
        logger.warning("composed part %s failed (%s), trace %s", name, type(error).__name__, trace_id)
        return unavailable(trace_id)
    return Part("ok", value, datetime.now(UTC), None)


# One part of a composed read: its value within 2 s, or unavailable with the time checked and the trace ID.
