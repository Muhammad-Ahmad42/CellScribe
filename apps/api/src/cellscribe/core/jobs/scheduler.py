import asyncio
import contextlib
import logging
from collections.abc import Callable
from dataclasses import dataclass
from datetime import UTC, datetime

from sqlalchemy import text
from sqlalchemy.exc import DBAPIError
from sqlalchemy.ext.asyncio import AsyncConnection, AsyncEngine, AsyncSession, async_sessionmaker

from cellscribe.core.jobs import repository
from cellscribe.core.jobs.schedule import SCHEDULE, Entry, Planned, chain_jobs, period
from cellscribe.core.tenancy import open_transaction

logger = logging.getLogger("cellscribe.scheduler")

LOCK_KEY = 4_400_440_044
TRY_LOCK = text("SELECT pg_try_advisory_lock(:key)")
UNLOCK = text("SELECT pg_advisory_unlock(:key)")
WORKSPACES = text("SELECT w::text FROM core.workspace_ids_for_platform() AS w")
ORGANISATIONS = text("SELECT o::text FROM core.organisation_ids_for_platform() AS o")
HOLDER = text(
    "SELECT a.pid, a.usename::text AS login, a.usename = session_user AS ours "
    "FROM pg_locks l JOIN pg_stat_activity a ON a.pid = l.pid "
    "WHERE l.locktype = 'advisory' AND l.granted AND l.objsubid = 1 "
    "AND l.classid = CAST(:high AS oid) AND l.objid = CAST(:low AS oid)"
)


def utc_now() -> datetime:
    return datetime.now(UTC)


@dataclass(frozen=True)
class Pace:
    tick_seconds: float = 20.0
    wait_seconds: float = 10.0


class Scheduler:
    def __init__(
        self, engine: AsyncEngine, pace: Pace | None = None, clock: Callable[[], datetime] = utc_now
    ) -> None:
        self.engine = engine
        self.sessions: async_sessionmaker[AsyncSession] = async_sessionmaker(engine, expire_on_commit=False)
        self.pace = pace or Pace()
        self.clock = clock
        self.ticks = 0

    async def _plan(self, session: AsyncSession, entry: Entry, when: str) -> list[Planned]:
        if entry.fan_out == "none":
            return [Planned(entry.kind, f"{entry.kind}:{when}")]
        workspaces = list((await session.scalars(WORKSPACES)).all())
        organisations = list((await session.scalars(ORGANISATIONS)).all())
        return chain_jobs(entry, when, workspaces, organisations)

    async def tick(self) -> int:
        now, planned = self.clock(), 0
        async with open_transaction(self.sessions, workspace_id=None, user_id=None) as session:
            for entry in SCHEDULE:
                when = period(entry, now)
                if when is None:
                    continue
                for job in await self._plan(session, entry, when):
                    await repository.enqueue_platform(session, job.kind, job.payload, job.dedupe_key)
                    planned += 1
        self.ticks += 1
        return planned

    async def _sleep(self, stopping: asyncio.Event, seconds: float) -> None:
        with contextlib.suppress(TimeoutError):
            await asyncio.wait_for(stopping.wait(), timeout=seconds)

    async def _hold(self, connection: AsyncConnection, stopping: asyncio.Event) -> None:
        while not stopping.is_set():
            await connection.execute(text("SELECT 1"))
            await self.tick()
            await self._sleep(stopping, self.pace.tick_seconds)
        await connection.execute(UNLOCK, {"key": LOCK_KEY})

    async def _report_holder(self, connection: AsyncConnection) -> None:
        params = {"high": LOCK_KEY >> 32, "low": LOCK_KEY & 0xFFFFFFFF}
        holder = (await connection.execute(HOLDER, params)).first()
        if holder is not None and not holder.ours:
            logger.error(
                "the scheduler lock is held by login %s (pid %s), not by a scheduler; waiting",
                holder.login,
                holder.pid,
            )
            return
        logger.info("another scheduler holds the lock; waiting")

    async def _attempt(self, stopping: asyncio.Event) -> None:
        async with self.engine.connect() as plain:
            connection = await plain.execution_options(isolation_level="AUTOCOMMIT")
            if not await connection.scalar(TRY_LOCK, {"key": LOCK_KEY}):
                await self._report_holder(connection)
                await self._sleep(stopping, self.pace.wait_seconds)
                return
            logger.info("scheduler holds the lock")
            await self._hold(connection, stopping)

    async def run(self, stopping: asyncio.Event) -> None:
        while not stopping.is_set():
            try:
                await self._attempt(stopping)
            except (DBAPIError, OSError) as error:
                logger.warning("scheduler lost the database: %s", type(error).__name__)
                await self._sleep(stopping, self.pace.wait_seconds)
        logger.info("scheduler stopped")


# The scheduler: one copy holds an advisory lock on its own session and each tick only enqueues what is due.
