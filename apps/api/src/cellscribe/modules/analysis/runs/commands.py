from collections.abc import Awaitable, Callable
from dataclasses import dataclass
from uuid import UUID

from fastapi.responses import JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.etags import etag
from cellscribe.core.idempotency.service import Answer, RequestKey, run_once
from cellscribe.core.problems import NOT_FOUND, ProblemError, ProblemType
from cellscribe.modules.analysis import service
from cellscribe.modules.analysis.runs.run_schemas import RunCommandAccepted
from cellscribe.modules.analysis.runs.run_view import read_run
from cellscribe.modules.analysis.runs.schemas import JobRef
from cellscribe.modules.analysis.store import runs as store
from cellscribe.modules.analysis.texts import RUN_NOT_CANCELLABLE, RUN_NOT_RETRYABLE


async def accepted(
    session: AsyncSession, context: WorkspaceContext, run_id: UUID, trace_id: str, refusal: ProblemType
) -> Answer:
    row = await store.get_run(session, run_id)
    if row is None:
        raise ProblemError(NOT_FOUND)
    if row.job_id is None:
        raise ProblemError(refusal)
    run = await read_run(session, context, run_id, trace_id)
    return Answer(
        202, RunCommandAccepted(run=run, job=JobRef(id=str(row.job_id))), {"ETag": etag(row.version)}
    )


@dataclass(frozen=True)
class Command:
    change: Callable[[AsyncSession, UUID], Awaitable[object]]
    refusal: ProblemType


CANCEL = Command(service.cancel_run, RUN_NOT_CANCELLABLE)
RETRY = Command(service.retry_run, RUN_NOT_RETRYABLE)


async def command(
    context: WorkspaceContext, asked: RequestKey, run_id: UUID, trace_id: str, which: Command
) -> JSONResponse:
    async def work(session: AsyncSession) -> Answer:
        await which.change(session, run_id)
        return await accepted(session, context, run_id, trace_id, which.refusal)

    return await run_once(context, asked, work)


async def cancel_run(
    context: WorkspaceContext, asked: RequestKey, run_id: UUID, trace_id: str
) -> JSONResponse:
    return await command(context, asked, run_id, trace_id, CANCEL)


async def retry_run(
    context: WorkspaceContext, asked: RequestKey, run_id: UUID, trace_id: str
) -> JSONResponse:
    return await command(context, asked, run_id, trace_id, RETRY)


# cancelRun and retryRun: C's run functions in one idempotent transaction, answering the run as it now stands.
