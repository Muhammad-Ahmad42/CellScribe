from collections.abc import Mapping
from contextlib import AbstractAsyncContextManager
from dataclasses import dataclass, field
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from cellscribe.core.events.progress import job_progress
from cellscribe.core.jobs import repository
from cellscribe.core.jobs.repository import ClaimedJob, Lock
from cellscribe.core.tenancy import open_transaction


class JobLockLostError(Exception):
    pass


class JobDeferredError(Exception):
    def __init__(self, seconds: int) -> None:
        super().__init__("deferred")
        self.seconds = max(1, min(int(seconds), 3600))


@dataclass
class JobContext:
    job: ClaimedJob
    worker: str
    sessions: async_sessionmaker[AsyncSession]
    services: Mapping[str, object] = field(default_factory=dict)

    @property
    def id(self) -> int:
        return self.job.id

    @property
    def payload(self) -> Mapping[str, object]:
        return self.job.payload

    @property
    def workspace_id(self) -> UUID | None:
        return self.job.workspace_id

    @property
    def lock(self) -> Lock:
        return Lock(self.job.id, self.worker, self.job.lock_token)

    def transaction(self) -> AbstractAsyncContextManager[AsyncSession]:
        return open_transaction(self.sessions, workspace_id=self.job.workspace_id, user_id=None)

    async def set_step(self, step: str | None) -> None:
        async with self.transaction() as session:
            if not await repository.set_step(session, self.lock, step):
                raise JobLockLostError
            if self.job.workspace_id is not None:
                await job_progress(session, self.id)

    def service(self, name: str) -> object:
        return self.services[name]


# What a handler gets: its job, a transaction under its workspace, its step, services and a way to wait.
