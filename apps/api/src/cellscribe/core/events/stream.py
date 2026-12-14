import time
from collections.abc import AsyncIterator
from dataclasses import dataclass
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from cellscribe.core.access.membership import read_membership
from cellscribe.core.events import reader
from cellscribe.core.events.broadcaster import Broadcaster
from cellscribe.core.events.cursor import Cursor, parse_cursor
from cellscribe.core.events.frames import HEARTBEAT, OutboxRow, event_frame, reset_frame, retry_frame
from cellscribe.core.events.registry import EventType
from cellscribe.core.events.subscription import Subscription
from cellscribe.core.tenancy import open_transaction


@dataclass(frozen=True)
class StreamPlan:
    broadcaster: Broadcaster
    subscription: Subscription
    sessions: async_sessionmaker[AsyncSession]
    requested: str | None
    ends_at: float | None

    @property
    def workspace_id(self) -> UUID:
        return self.subscription.workspace_id

    @property
    def user_id(self) -> UUID:
        return self.subscription.user_id


@dataclass
class Opening:
    cursor: Cursor
    rows: list[OutboxRow]
    reset: bool


async def _replay(session: AsyncSession, plan: StreamPlan, start: Cursor) -> list[OutboxRow]:
    found: list[OutboxRow] = []
    batch = plan.broadcaster.timing.read_batch
    while True:
        rows = await reader.rows_after(session, start, batch)
        found += [row for row in rows if plan.subscription.wants(row)]
        if len(rows) < batch:
            return found
        start = rows[-1].cursor


async def opening(plan: StreamPlan) -> Opening:
    asked = parse_cursor(plan.requested)
    window = plan.broadcaster.timing.replay_window_seconds
    async with open_transaction(plan.sessions, workspace_id=plan.workspace_id, user_id=None) as session:
        if asked is not None and await reader.replayable(session, asked, window):
            rows = await _replay(session, plan, asked)
            return Opening(rows[-1].cursor if rows else asked, rows, reset=False)
        return Opening(await reader.horizon(session), [], reset=plan.requested is not None)


async def still_member(plan: StreamPlan) -> bool:
    return await read_membership(plan.sessions, plan.user_id, plan.workspace_id) is not None


def _next_wait(plan: StreamPlan, beat_at: float, check_at: float) -> float:
    soonest = min(beat_at, check_at, plan.ends_at or check_at)
    return soonest - time.monotonic()


async def _live(plan: StreamPlan, last: Cursor) -> AsyncIterator[bytes]:
    timing = plan.broadcaster.timing
    beat_at = time.monotonic() + timing.heartbeat_seconds
    check_at = time.monotonic() + timing.membership_check_seconds
    while plan.subscription.ended is None:
        row = await plan.subscription.next(_next_wait(plan, beat_at, check_at))
        now = time.monotonic()
        if plan.ends_at is not None and now >= plan.ends_at:
            return
        if row is not None and row.cursor > last:
            if row.type == EventType.MEMBERSHIP_CHANGED and not await still_member(plan):
                return
            last = row.cursor
            yield event_frame(row)
        if now >= check_at:
            if not await still_member(plan):
                return
            check_at = now + timing.membership_check_seconds
        if now >= beat_at:
            beat_at = now + timing.heartbeat_seconds
            yield HEARTBEAT


async def event_stream(plan: StreamPlan) -> AsyncIterator[bytes]:
    try:
        yield retry_frame(plan.broadcaster.timing.reconnect_ms)
        found = await opening(plan)
        if found.reset:
            yield reset_frame()
        for row in found.rows:
            yield event_frame(row)
        async for frame in _live(plan, found.cursor):
            yield frame
    finally:
        plan.broadcaster.unsubscribe(plan.subscription)


# One open stream: replay inside the window or reset, then live rows, heartbeats and membership checks.
