from typing import Annotated

from fastapi import APIRouter, Depends, Path, Query, Request
from fastapi.responses import JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext, require
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.idempotency.service import Answer, RequestKey, request_key, run_once
from cellscribe.core.jobs.catalogue import core_registry
from cellscribe.core.jobs.registry import JobRegistry
from cellscribe.core.queue import service
from cellscribe.core.queue.schemas import JobRetryAccepted, JobsSummary, JobState, QueueJobPage

router = APIRouter(prefix="/v1/workspaces/{ws}/jobs", tags=["jobs"])


def registry_of(request: Request) -> JobRegistry:
    found = getattr(request.app.state, "jobs", None)
    return found if isinstance(found, JobRegistry) else core_registry()


@router.get(
    "",
    operation_id="listJobs",
    response_model=QueueJobPage,
    summary="List the workspace's running, waiting and failed jobs",
    description=(
        "Failed first, then running, then waiting, each oldest first; status columns only. Needs jobs.read."
    ),
)
async def list_jobs(
    context: Annotated[WorkspaceContext, Depends(require(Capability.JOBS_READ))],
    registry: Annotated[JobRegistry, Depends(registry_of)],
    state: Annotated[JobState | None, Query()] = None,
    limit: Annotated[int, Query(ge=1, le=200)] = 50,
    cursor: Annotated[str | None, Query(min_length=1, max_length=200)] = None,
) -> QueueJobPage:
    return await service.list_jobs(context, registry, state, limit, cursor)


@router.get(
    "/summary",
    operation_id="getJobsSummary",
    response_model=JobsSummary,
    summary="Count the queue's jobs, with the oldest wait and the files in progress",
    description="The counts per state and the oldest waiting job of the workspace. Needs jobs.read.",
)
async def jobs_summary(
    context: Annotated[WorkspaceContext, Depends(require(Capability.JOBS_READ))],
    registry: Annotated[JobRegistry, Depends(registry_of)],
) -> JobsSummary:
    return await service.summary(context, registry)


@router.post(
    "/{jobId}/retry",
    operation_id="retryJob",
    status_code=202,
    response_model=JobRetryAccepted,
    summary="Retry a failed job",
    description=(
        "Puts a dead-lettered job back in the queue from failed only, counted and audited. Needs jobs.retry; "
        "a repeat with the same Idempotency-Key within 24 hours answers as the first did."
    ),
)
async def retry_job(
    context: Annotated[WorkspaceContext, Depends(require(Capability.JOBS_RETRY))],
    job_id: Annotated[str, Path(alias="jobId", pattern=r"^[0-9]+$", max_length=20)],
    asked: Annotated[RequestKey, Depends(request_key)],
    registry: Annotated[JobRegistry, Depends(registry_of)],
) -> JSONResponse:
    async def work(session: AsyncSession) -> Answer:
        return Answer(202, await service.retry(session, context, registry, int(job_id)))

    return await run_once(context, asked, work)


# F4's routes in core/: the job list, its summary and the retry, each behind its declared capability.
