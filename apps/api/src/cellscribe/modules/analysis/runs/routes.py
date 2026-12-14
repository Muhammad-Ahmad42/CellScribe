from dataclasses import dataclass
from datetime import date
from typing import Annotated, Literal
from uuid import UUID

from fastapi import APIRouter, Depends, Path, Query, Request, Response
from fastapi.responses import JSONResponse

from cellscribe.core.access.workspace import WorkspaceContext, require
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.etags import etag
from cellscribe.core.http_hardening import trace_id_for
from cellscribe.core.idempotency.service import RequestKey, request_key
from cellscribe.modules.analysis.runs import commands, list_view, start
from cellscribe.modules.analysis.runs.cells_schemas import RunRequest
from cellscribe.modules.analysis.runs.repository import ListFilter
from cellscribe.modules.analysis.runs.run_schemas import Run, RunCommandAccepted, RunPage, RunsStarted
from cellscribe.modules.analysis.runs.run_view import read_run
from cellscribe.modules.analysis.store import runs as store

router = APIRouter(tags=["analyses"])
Reader = Annotated[WorkspaceContext, Depends(require(Capability.ANALYSES_READ))]
Runner = Annotated[WorkspaceContext, Depends(require(Capability.ANALYSES_RUN))]
Key = Annotated[RequestKey, Depends(request_key)]
RunId = Annotated[UUID, Path(alias="runId", description="The run's ID.")]
Limit = Annotated[int, Query(ge=1, le=200, description="How many items a page holds.")]
Cursor = Annotated[str | None, Query(min_length=1, description="The next_cursor of the page before.")]


@dataclass(frozen=True)
class ListParams:
    state: Literal["running", "done", "failed"] | None
    trigger: str | None
    day: date | None
    limit: int
    cursor: str | None


def list_params(
    state: Annotated[Literal["running", "done", "failed"] | None, Query(description="One state.")] = None,
    trigger: Annotated[str | None, Query(description="Triggers, comma-separated.")] = None,
    day: Annotated[date | None, Query(description="The day analysed.")] = None,
    limit: Limit = 50,
    cursor: Cursor = None,
) -> ListParams:
    return ListParams(state, trigger, day, limit, cursor)


@router.get(
    "/runs",
    operation_id="listRuns",
    response_model=RunPage,
    summary="List analysis runs, newest first",
    description=(
        "Every run, scheduled, from an email or started by hand, newest first, cursor-paged. "
        "State `running` also matches queued and stopping runs. Needs analyses.read."
    ),
)
async def list_runs(context: Reader, params: Annotated[ListParams, Depends(list_params)]) -> RunPage:
    segment = None if params.state is None else list_view.SEGMENTS[params.state]
    found = ListFilter(segment, list_view.parse_triggers(params.trigger), params.day)
    async with context.transaction() as session:
        return await list_view.run_page(session, context, found, params.cursor, params.limit)


@router.post(
    "/runs",
    operation_id="startRuns",
    response_model=RunsStarted,
    status_code=202,
    summary="Start an analysis, one run per day",
    description=(
        "One queued run and one job for each day of the range, at most 31 days. Every day needs a "
        "current load. Safe to repeat with the same key. Needs analyses.run."
    ),
)
async def start_runs(context: Runner, asked: Key, body: RunRequest) -> JSONResponse:
    return await start.start_runs(context, asked, body)


@router.get(
    "/runs/{runId}",
    operation_id="getRun",
    response_model=Run,
    summary="Get one analysis run with its summary",
    description=(
        "The run with its eight steps, files, scope, summary, actions and marks. The ETag is the run's "
        "version. A run whose job died reads as failed. Needs analyses.read."
    ),
)
async def get_run(context: Reader, request: Request, response: Response, run_id: RunId) -> Run:
    async with context.transaction() as session:
        run = await read_run(session, context, run_id, trace_id_for(request))
        row = await store.get_run(session, run_id)
    response.headers["ETag"] = etag(0 if row is None else row.version)
    return run


@router.post(
    "/runs/{runId}/cancel",
    operation_id="cancelRun",
    response_model=RunCommandAccepted,
    status_code=202,
    summary="Cancel a run after its current step",
    description=(
        "A queued run is cancelled at once; a running one stops after its step. A run that ended "
        "answers 409. Needs analyses.run."
    ),
)
async def cancel_run(context: Runner, request: Request, asked: Key, run_id: RunId) -> JSONResponse:
    return await commands.cancel_run(context, asked, run_id, trace_id_for(request))


@router.post(
    "/runs/{runId}/retry",
    operation_id="retryRun",
    response_model=RunCommandAccepted,
    status_code=202,
    summary="Retry a run's failed step",
    description=(
        "Queues the dead-lettered job again; it resumes from the failed step. A run with no failed step, "
        "or one that failed on an unreadable file, answers 409. Needs analyses.run."
    ),
)
async def retry_run(context: Runner, request: Request, asked: Key, run_id: RunId) -> JSONResponse:
    return await commands.retry_run(context, asked, run_id, trace_id_for(request))


# The runs routes of E1, E2 and E5: list, start, read, cancel and retry.
