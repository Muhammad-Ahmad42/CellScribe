from datetime import UTC, datetime, timedelta
from uuid import UUID

from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.idempotency.service import Answer, RequestKey, run_once
from cellscribe.core.ids import uuid7
from cellscribe.core.jobs import repository as queue
from cellscribe.core.problems import RATE_LIMITED, ProblemError
from cellscribe.modules.workflow.audit import repository
from cellscribe.modules.workflow.problems import CHECK_RUNNING
from cellscribe.modules.workflow.schemas import Strict

LOCK = text("SELECT pg_advisory_xact_lock(hashtextextended(:name, 0))")
WAIT = timedelta(minutes=10)


class JobRef(Strict):
    id: str


class CheckAccepted(Strict):
    job: JobRef


async def start(session: AsyncSession, context: WorkspaceContext) -> CheckAccepted:
    await session.execute(LOCK, {"name": f"audit_check:{context.workspace_id}"})
    open_jobs = (await session.execute(repository.OPEN_CHECKS)).all()
    if any(each.state in ("waiting", "running") for each in open_jobs):
        raise ProblemError(CHECK_RUNNING)
    last = await session.scalar(repository.RECENT_ON_DEMAND)
    if isinstance(last, datetime) and datetime.now(UTC) - last < WAIT:
        seconds = int((WAIT - (datetime.now(UTC) - last)).total_seconds()) + 1
        raise ProblemError(RATE_LIMITED, headers={"Retry-After": str(seconds)})
    payload: dict[str, object] = {"requester_id": str(context.user_id)}
    job = await queue.enqueue(session, "audit_check", payload, f"audit_check:{uuid7()}")
    return CheckAccepted(job=JobRef(id=str(job)))


async def verify(context: WorkspaceContext, asked: RequestKey) -> JSONResponse:
    async def work(session: AsyncSession) -> Answer:
        return Answer(202, await start(session, context))

    return await run_once(context, asked, work)


def requester_of(payload: object) -> UUID:
    return UUID(str(payload))


# verifyAuditChain: one check at a time under an advisory lock, at most one every ten minutes, as a job.
