import asyncio
import contextlib
import logging
import time
from collections import Counter
from dataclasses import dataclass, field
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from cellscribe.core.events import reader
from cellscribe.core.events.cursor import Cursor
from cellscribe.core.events.frames import OutboxRow
from cellscribe.core.events.subscription import Subscription
from cellscribe.core.events.timing import EventTiming
from cellscribe.core.tenancy import open_transaction

logger = logging.getLogger("cellscribe.events")


class StreamLimitError(Exception):
    pass


@dataclass
class Feed:
    cursor: Cursor
    subscribers: set[Subscription] = field(default_factory=set)
    lock: asyncio.Lock = field(default_factory=asyncio.Lock)


class Broadcaster:
    def __init__(self, sessions: async_sessionmaker[AsyncSession], timing: EventTiming) -> None:
        self.sessions = sessions
        self.timing = timing
        self._feeds: dict[UUID, Feed] = {}
        self._streams: Counter[UUID] = Counter()
        self._dirty: set[UUID] = set()
        self._wake = asyncio.Event()
        self._opening = asyncio.Lock()

    async def _start_cursor(self, workspace_id: UUID) -> Cursor:
        async with open_transaction(self.sessions, workspace_id=workspace_id, user_id=None) as session:
            return await reader.horizon(session)

    async def subscribe(self, workspace_id: UUID, user_id: UUID) -> Subscription:
        if self._streams[user_id] >= self.timing.streams_per_user:
            raise StreamLimitError
        self._streams[user_id] += 1
        subscription = Subscription(workspace_id, user_id, self.timing.queue_size)
        try:
            async with self._opening:
                feed = self._feeds.get(workspace_id)
                if feed is None:
                    feed = Feed(await self._start_cursor(workspace_id))
                    self._feeds[workspace_id] = feed
                feed.subscribers.add(subscription)
        except BaseException:
            self._release(user_id)
            raise
        return subscription

    def _release(self, user_id: UUID) -> None:
        self._streams[user_id] -= 1
        if self._streams[user_id] <= 0:
            del self._streams[user_id]

    def unsubscribe(self, subscription: Subscription) -> None:
        feed = self._feeds.get(subscription.workspace_id)
        if feed is None or subscription not in feed.subscribers:
            return
        feed.subscribers.discard(subscription)
        self._release(subscription.user_id)
        if not feed.subscribers:
            del self._feeds[subscription.workspace_id]

    def notify(self, workspace_id: UUID) -> None:
        if workspace_id in self._feeds:
            self._dirty.add(workspace_id)
            self._wake.set()

    def watched(self) -> list[UUID]:
        return list(self._feeds)

    def _fan_out(self, feed: Feed, rows: list[OutboxRow]) -> None:
        for row in rows:
            feed.cursor = row.cursor
            for subscription in list(feed.subscribers):
                if subscription.wants(row) and not subscription.offer(row):
                    logger.info("a slow event stream was dropped; it reconnects and replays")
                    self.unsubscribe(subscription)

    async def read(self, workspace_id: UUID) -> None:
        feed = self._feeds.get(workspace_id)
        if feed is None:
            return
        async with feed.lock:
            while True:
                async with open_transaction(
                    self.sessions, workspace_id=workspace_id, user_id=None
                ) as session:
                    rows = await reader.rows_after(session, feed.cursor, self.timing.read_batch)
                self._fan_out(feed, rows)
                if len(rows) < self.timing.read_batch or self._feeds.get(workspace_id) is not feed:
                    return

    async def _pass(self, targets: list[UUID]) -> None:
        failed = False
        for workspace_id in targets:
            try:
                await self.read(workspace_id)
            except Exception as error:
                logger.warning("event read failed: %s", type(error).__name__)
                self._dirty.add(workspace_id)
                failed = True
        if failed:
            await asyncio.sleep(self.timing.listen_retry_seconds)

    async def run(self) -> None:
        last_poll = time.monotonic()
        while True:
            with contextlib.suppress(TimeoutError):
                async with asyncio.timeout(self.timing.poll_seconds):
                    await self._wake.wait()
            self._wake.clear()
            due = time.monotonic() - last_poll >= self.timing.poll_seconds
            targets = self.watched() if due else list(self._dirty)
            self._dirty.clear()
            if due:
                last_poll = time.monotonic()
            await self._pass(targets)

    def close_all(self) -> None:
        for feed in list(self._feeds.values()):
            for subscription in list(feed.subscribers):
                subscription.end("closed")
                self.unsubscribe(subscription)


# One per API process: per-workspace cursors past the xmin horizon, fanned out to bounded stream queues.
