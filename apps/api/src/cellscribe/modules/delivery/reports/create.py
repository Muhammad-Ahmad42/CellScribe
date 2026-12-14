from datetime import date
from uuid import UUID

from fastapi.responses import JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.idempotency.service import Answer, RequestKey, run_once
from cellscribe.core.ids import uuid7
from cellscribe.core.problems import VALIDATION, FieldError, ProblemError
from cellscribe.modules.delivery import repository
from cellscribe.modules.delivery.reports.analysis_reads import day_runs
from cellscribe.modules.delivery.reports.schemas import JobRef, ReportCreate, ReportCreated
from cellscribe.modules.delivery.reports.view import to_report
from cellscribe.modules.delivery.repository import NewReport
from cellscribe.modules.delivery.sending.report_queue import usable_list

MAX_DAYS = 92


def _error(pointer: str, detail: str, code: str | None = None) -> ProblemError:
    field = FieldError.model_validate({"pointer": pointer, "detail": detail, "code": code})
    return ProblemError(VALIDATION, errors=[field])


def _title(first: date, last: date) -> str:
    one = f"{first.day} {first:%b}"
    return f"KPI report · {one}" if first == last else f"KPI report · {one} to {last.day} {last:%b}"


async def _check(session: AsyncSession, body: ReportCreate) -> None:
    first, last = body.period.from_, body.period.to
    if last < first:
        raise _error("/period/from", "must not be after the last day", "from_after_to")
    if (last - first).days + 1 > MAX_DAYS:
        raise _error("/period/to", "is more than 92 days", "range_too_long")
    if body.cells.get("kind") != "all" or body.kpi_slots is not None:
        raise _error("/cells", "Only all cells and all KPIs are built so far")
    if body.schedule is not None:
        raise _error("/schedule", "Schedules are not built yet")
    if "xlsx" in body.formats:
        raise _error("/formats", "Excel files are not built yet")
    if body.recipient_list_id is not None and not await usable_list(session, body.recipient_list_id):
        raise _error("/recipient_list_id", "This list can't receive reports", "list_not_usable")
    if body.recipient_list_id is not None and not body.formats:
        raise _error("/formats", "Pick at least one file to send")
    if not await day_runs(session, first, last):
        raise _error("/period/from", "No day in this period has been analysed", "no_analysed_day")


async def _make(session: AsyncSession, body: ReportCreate) -> Answer:
    await _check(session, body)
    first, last = body.period.from_, body.period.to
    report_id: UUID = uuid7()
    new = NewReport(
        report_id,
        "on_demand",
        _title(first, last),
        first,
        last,
        body.cells,
        None,
        body.recipient_list_id,
        list(body.formats) or ["pdf"],
        body.pdf_theme,
    )
    await repository.insert_report(session, new)
    await repository.audit(session, "report.created", f"delivery.report:{report_id}", {"kind": "on_demand"})
    job = await repository.enqueue(session, "report", {"report_id": str(report_id)}, f"report:{report_id}")
    row = await repository.get_report(session, report_id)
    if row is None:
        raise LookupError("report")
    return Answer(202, ReportCreated(report=to_report(row), schedule=None, job=JobRef(id=str(job))))


async def create_report(context: WorkspaceContext, asked: RequestKey, body: ReportCreate) -> JSONResponse:
    return await run_once(context, asked, lambda session: _make(session, body))


# createReport: checked, written with its audit event and its build job in one idempotent transaction.
