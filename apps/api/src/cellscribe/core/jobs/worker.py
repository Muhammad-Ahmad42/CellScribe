import asyncio
import contextlib
import logging
from collections.abc import Mapping
from dataclasses import dataclass, field

from sqlalchemy.exc import DBAPIError
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from cellscribe.core.events.progress import job_progress
from cellscribe.core.jobs import repository
from cellscribe.core.jobs.context import JobContext
from cellscribe.core.jobs.registry import JobRegistry, Scope
from cellscribe.core.jobs.repository import ClaimedJob
from cellscribe.core.jobs.runner import Outcome, Timing, failure, run_job
from cellscribe.core.tenancy import open_transaction

logger = logging.getLogger("cellscribe.jobs")


@dataclass(frozen=True)
class WorkerSpec:
    scope: Scope
    name: str
    timing: Timing = field(default_factory=Timing)
    services: Mapping[str, object] = field(default_factory=dict)


class Worker:
    def __init__(
        self, registry: JobRegistry, sessions: async_sessionmaker[AsyncSession], spec: WorkerSpec
    ) -> None:
        self.registry = registry
        self.sessions = sessions
        self.scope = spec.scope
        self.name = spec.name
        self.services = spec.services
        self.timing = spec.timing
        self.kinds = registry.names(spec.scope)

    async def _claim(self) -> ClaimedJob | None:
        if not self.kinds:
            return None
        async with open_transaction(self.sessions, workspace_id=None, user_id=None) as session:
            claimed = await repository.claim(session, self.kinds, self.name)
        if claimed is not None and claimed.workspace_id is not None:
            async with open_transaction(
                self.sessions, workspace_id=claimed.workspace_id, user_id=None
            ) as session:
                await job_progress(session, claimed.id)
        return claimed

    async def _record(self, context: JobContext, outcome: Outcome) -> None:
        if outcome.lost:
            logger.warning("job %s lost its lock; another worker may hold it", context.id)
            return
        workspace_id = context.workspace_id
        async with open_transaction(self.sessions, workspace_id=workspace_id, user_id=None) as session:
            if outcome.released:
                held = await repository.release(session, context.lock)
            elif outcome.deferred is not None:
                held = await repository.defer(session, context.lock, outcome.deferred)
            else:
                held = await repository.finish(session, context.lock, ok=outcome.ok, error=outcome.error)
            if held and workspace_id is not None:
                await job_progress(session, context.id)
        if not held:
            logger.warning("job %s was no longer held when it ended", context.id)

    async def run_once(self, stopping: asyncio.Event | None = None) -> bool:
        claimed = await self._claim()
        if claimed is None:
            return False
        context = JobContext(claimed, self.name, self.sessions, self.services)
        kind = self.registry.get(claimed.kind)
        if kind is None:
            outcome = failure("step_error", context, LookupError())
        else:
            outcome = await run_job(context, kind, stopping or asyncio.Event(), self.timing)
        await self._record(context, outcome)
        return True

    async def run(self, stopping: asyncio.Event) -> None:
        logger.info("worker %s started for %s kinds: %s", self.name, self.scope, ", ".join(self.kinds))
        while not stopping.is_set():
            try:
                worked = await self.run_once(stopping)
            except (DBAPIError, OSError) as error:
                logger.warning("worker %s could not reach the database: %s", self.name, type(error).__name__)
                worked = False
            if not worked:
                with contextlib.suppress(TimeoutError):
                    await asyncio.wait_for(stopping.wait(), timeout=self.timing.poll_seconds)
        logger.info("worker %s stopped", self.name)


# The claim loop: each claim, step and finish in its own short transaction, released on a graceful stop.
