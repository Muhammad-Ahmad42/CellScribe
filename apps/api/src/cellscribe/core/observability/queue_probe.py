import asyncio
import contextlib
import logging
from collections.abc import Awaitable, Callable

from sqlalchemy import text
from sqlalchemy.exc import DBAPIError
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from cellscribe.core.observability.telemetry import record_queue
from cellscribe.core.tenancy import open_transaction

logger = logging.getLogger("cellscribe.observability")
QUEUE = text(
    "SELECT count(*), coalesce(extract(epoch FROM now() - min(run_after)), 0) FROM core.job "
    "WHERE done_at IS NULL AND failed_at IS NULL AND run_after <= now()"
)
Reader = Callable[[], Awaitable[tuple[int, float]]]


def platform_reader(sessions: async_sessionmaker[AsyncSession]) -> Reader:
    async def read() -> tuple[int, float]:
        async with open_transaction(sessions, workspace_id=None, user_id=None) as session:
            row = (await session.execute(QUEUE)).one()
        return int(row[0]), max(float(row[1]), 0.0)

    return read


async def run_queue_probe(read: Reader, stopping: asyncio.Event, every: float = 15.0) -> None:
    while not stopping.is_set():
        try:
            record_queue(*await read())
        except (DBAPIError, OSError) as error:
            logger.warning("queue probe could not read the queue: %s", type(error).__name__)
        with contextlib.suppress(TimeoutError):
            await asyncio.wait_for(stopping.wait(), timeout=every)


# Feeds the queue depth and age gauges every 15 s; with a scheduler login it sees platform jobs only.
