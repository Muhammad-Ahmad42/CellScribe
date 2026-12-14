from collections.abc import Sequence
from datetime import date, timedelta

from fastapi.responses import JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.idempotency.service import Answer, RequestKey, run_once
from cellscribe.core.problems import VALIDATION, FieldError, ProblemError
from cellscribe.modules.analysis import service
from cellscribe.modules.analysis.runs import texts
from cellscribe.modules.analysis.runs.cells_schemas import RunCellsGroup, RunCellsList, RunRequest
from cellscribe.modules.analysis.runs.run_schemas import RunsStarted
from cellscribe.modules.analysis.runs.schemas import JobRef, StartedRun
from cellscribe.modules.analysis.schemas import RunScope
from cellscribe.modules.intake.service import loads_for_days
from cellscribe.modules.normalisation.service import cells_by_name, group_cells

MAX_DAYS = 31
MAX_EXCLUDED = 5000


def shape_errors(body: RunRequest) -> list[FieldError]:
    found: list[FieldError] = []
    if body.last_day < body.first_day:
        found.append(FieldError(pointer="/last_day", detail=texts.RANGE_BACKWARDS))
    elif (body.last_day - body.first_day).days + 1 > MAX_DAYS:
        found.append(FieldError(pointer="/last_day", detail=texts.RANGE_TOO_LONG, code="range_too_long"))
    ids = body.excluded_cell_ids
    if len(ids) > MAX_EXCLUDED or len(set(ids)) != len(ids) or any(each < 1 for each in ids):
        found.append(FieldError(pointer="/excluded_cell_ids", detail=texts.EXCLUDED_NOT_VALID))
    if body.kpi_slots is not None and len(set(body.kpi_slots)) != len(body.kpi_slots):
        found.append(FieldError(pointer="/kpi_slots", detail=texts.KPIS_NOT_DISTINCT))
    if isinstance(body.cells, RunCellsList) and len(set(body.cells.names)) != len(body.cells.names):
        found.append(FieldError(pointer="/cells/names", detail=texts.NAMES_NOT_DISTINCT))
    return found


async def resolve_cells(
    session: AsyncSession, body: RunRequest, errors: list[FieldError]
) -> tuple[str | None, tuple[int, ...] | None]:
    cells = body.cells
    if isinstance(cells, RunCellsGroup):
        group = await group_cells(session, cells.group_id)
        if group is None:
            errors.append(FieldError(pointer="/cells/group_id", detail=texts.GROUP_UNKNOWN))
            return None, None
        return group.name, group.cells
    if isinstance(cells, RunCellsList):
        named = await cells_by_name(session, cells.names)
        if named.unknown:
            detail = texts.unknown_cells_text(named.unknown)
            errors.append(FieldError(pointer="/cells/names", detail=detail, code="unknown_cells"))
        return None, tuple(sorted(set(named.found.values())))
    return None, None


async def check_days(session: AsyncSession, days: Sequence[date], errors: list[FieldError]) -> None:
    spans = await loads_for_days(session, days[0], days[-1])
    for day in days:
        if not any(each.first_day <= day <= each.last_day for each in spans):
            detail = texts.no_load_text(day)
            errors.append(FieldError(pointer="/first_day", detail=detail, code="no_load_for_day"))
            return


def days_of(body: RunRequest) -> list[date]:
    count = (body.last_day - body.first_day).days + 1
    return [body.first_day + timedelta(days=each) for each in range(count)]


def scope_of(body: RunRequest, name: str | None, ids: tuple[int, ...] | None) -> RunScope:
    cells = body.cells
    return RunScope(
        cells_kind=cells.kind,
        group_id=cells.group_id if isinstance(cells, RunCellsGroup) else None,
        group_name=name,
        cell_ids=ids,
        excluded_cell_ids=tuple(body.excluded_cell_ids),
        kpi_slots=None if body.kpi_slots is None else tuple(body.kpi_slots),
        trigger="manual",
    )


async def started(session: AsyncSession, context: WorkspaceContext, body: RunRequest) -> RunsStarted:
    errors = shape_errors(body)
    name, ids = await resolve_cells(session, body, errors)
    if not any(each.pointer == "/last_day" for each in errors):
        await check_days(session, days_of(body), errors)
    if errors:
        raise ProblemError(VALIDATION, errors=errors)
    scope = scope_of(body, name, ids)
    news = [service.NewRun(day, scope, context.user_id) for day in days_of(body)]
    made = await service.create_runs(session, news)
    items = [StartedRun(id=each.run_id, day=each.day, job=JobRef(id=str(each.job_id))) for each in made]
    return RunsStarted(runs=items, job=items[0].job)


async def start_runs(context: WorkspaceContext, asked: RequestKey, body: RunRequest) -> JSONResponse:
    async def work(session: AsyncSession) -> Answer:
        return Answer(202, await started(session, context, body))

    return await run_once(context, asked, work)


# startRuns: the request's checks, cells resolved to IDs, one queued run and job per day, all in one key.
