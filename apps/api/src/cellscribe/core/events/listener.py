import asyncio
import contextlib
import logging
from collections.abc import Callable, Coroutine
from uuid import UUID

import psycopg
from psycopg.conninfo import make_conninfo
from sqlalchemy import URL

from cellscribe.core.events.broadcaster import Broadcaster

logger = logging.getLogger("cellscribe.events")

CHANNEL = "cellscribe_events"
APPLICATION_NAME = "cellscribe-events"


def listen_conninfo(url: URL) -> str:
    return make_conninfo(
        host=url.host or "",
        port=url.port or 5432,
        user=url.username or "",
        password=url.password or "",
        dbname=url.database or "",
        application_name=APPLICATION_NAME,
    )


def notified_workspace(payload: str) -> UUID | None:
    head, _, _ = payload.partition(":")
    try:
        return UUID(head)
    except ValueError:
        return None


async def _listen_once(broadcaster: Broadcaster, conninfo: str) -> None:
    async with await psycopg.AsyncConnection.connect(conninfo, autocommit=True) as connection:
        await connection.execute(f"LISTEN {CHANNEL}")
        for workspace_id in broadcaster.watched():
            broadcaster.notify(workspace_id)
        async for notice in connection.notifies():
            found = notified_workspace(notice.payload)
            if found is not None:
                broadcaster.notify(found)


async def listen(broadcaster: Broadcaster, conninfo: str) -> None:
    while True:
        try:
            await _listen_once(broadcaster, conninfo)
        except Exception as error:
            logger.warning("event listener lost its connection: %s", type(error).__name__)
        await asyncio.sleep(broadcaster.timing.listen_retry_seconds)


async def supervise(name: str, start: Callable[[], Coroutine[None, None, None]], pause: float) -> None:
    while True:
        try:
            await start()
            logger.error("%s ended; restarting it", name)
        except Exception as error:
            logger.error("%s stopped on %s; restarting it", name, type(error).__name__)
        await asyncio.sleep(pause)


class EventsRuntime:
    def __init__(self, broadcaster: Broadcaster, conninfo: str) -> None:
        self.broadcaster = broadcaster
        self.conninfo = conninfo
        self._tasks: list[asyncio.Task[None]] = []

    def start(self) -> None:
        pause = self.broadcaster.timing.listen_retry_seconds
        self._tasks = [
            asyncio.create_task(supervise("event reader", self.broadcaster.run, pause), name="events-reader"),
            asyncio.create_task(
                supervise("event listener", lambda: listen(self.broadcaster, self.conninfo), pause),
                name="events-listener",
            ),
        ]

    @property
    def alive(self) -> bool:
        return bool(self._tasks) and not any(task.done() for task in self._tasks)

    async def stop(self) -> None:
        self.broadcaster.close_all()
        for task in self._tasks:
            task.cancel()
        for task in self._tasks:
            with contextlib.suppress(asyncio.CancelledError, Exception):
                await task
        self._tasks = []


# The broadcaster's own connection outside the pool: LISTEN, wake the reader, both supervised and restarted.
