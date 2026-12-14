import re
from dataclasses import dataclass
from datetime import date
from typing import Annotated, Literal
from uuid import UUID

from fastapi import APIRouter, Depends, Path, Query, Request, Response
from fastapi.responses import JSONResponse

from cellscribe.core.access.workspace import WorkspaceContext, require
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.idempotency.service import RequestKey, request_key
from cellscribe.core.problems import NOT_FOUND, UNAVAILABLE, ProblemError
from cellscribe.integrations.storage.settings import StorageRuntime
from cellscribe.modules.delivery import repository
from cellscribe.modules.delivery.reports import create, files, reads
from cellscribe.modules.delivery.reports.schemas import ReportCreate, ReportPage, ReportRead, SheetPage
from cellscribe.modules.delivery.reports.sheets import sheet_page
from cellscribe.modules.delivery.reports.view import to_read

router = APIRouter(tags=["reports"])
Reader = Annotated[WorkspaceContext, Depends(require(Capability.REPORTS_READ))]
Creator = Annotated[WorkspaceContext, Depends(require(Capability.REPORTS_CREATE))]
Key = Annotated[RequestKey, Depends(request_key)]
ReportId = Annotated[UUID, Path(alias="reportId", description="The report's ID.")]
Limit = Annotated[int, Query(ge=1, le=200, description="How many items a page holds.")]
Cursor = Annotated[str | None, Query(min_length=1, description="The next_cursor of the page before.")]
XLSX_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
UNSAFE = re.compile(r"[^A-Za-z0-9 ._-]")


@dataclass(frozen=True)
class ListParams:
    kind: str | None
    state: Literal["ready", "generating", "failed"] | None
    day: date | None
    limit: int
    cursor: str | None


def list_params(
    kind: Annotated[str | None, Query(description="Kinds, comma-separated.")] = None,
    state: Annotated[Literal["ready", "generating", "failed"] | None, Query(description="One state.")] = None,
    day: Annotated[date | None, Query(description="A day the period holds.")] = None,
    limit: Limit = 50,
    cursor: Cursor = None,
) -> ListParams:
    return ListParams(kind, state, day, limit, cursor)


async def _built(context: WorkspaceContext, report_id: UUID) -> dict[str, object]:
    async with context.transaction() as session:
        row = await repository.get_report(session, report_id)
    if row is None:
        raise ProblemError(NOT_FOUND)
    return dict(row)


@router.get(
    "/reports",
    operation_id="listReports",
    response_model=ReportPage,
    summary="List the workspace's reports, newest first",
    description="Reports newest first, cursor-paged, with kind, state and day filters. Needs reports.read.",
)
async def list_reports(context: Reader, params: Annotated[ListParams, Depends(list_params)]) -> ReportPage:
    async with context.transaction() as session:
        paging = (params.cursor, params.limit)
        return await reads.report_page(session, params.state, params.kind, params.day, paging)


@router.post(
    "/reports",
    operation_id="createReport",
    response_model=None,
    status_code=202,
    summary="Create a report",
    description="Queues the build of a report for a period and returns it, generating. Needs reports.create.",
)
async def create_report(context: Creator, asked: Key, body: ReportCreate) -> JSONResponse:
    return await create.create_report(context, asked, body)


@router.get(
    "/reports/{reportId}",
    operation_id="getReport",
    response_model=ReportRead,
    summary="Get one report",
    description="The report with its counts, branding and sheets. Needs reports.read.",
)
async def get_report(context: Reader, report_id: ReportId) -> ReportRead:
    async with context.transaction() as session:
        row = await repository.get_report(session, report_id)
        if row is None or row["kind"] not in repository.LISTED_KINDS:
            raise ProblemError(NOT_FOUND)
        return to_read(row, await reads.display_name(session))


@router.get(
    "/reports/{reportId}/sheets/{sheetId}",
    operation_id="getReportSheet",
    response_model=SheetPage,
    summary="Get one page of a report's sheet",
    description="A table sheet's columns and rows from the stored report. Needs reports.read.",
)
async def get_sheet(
    context: Reader,
    report_id: ReportId,
    sheet_id: Annotated[str, Path(alias="sheetId", max_length=64, pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$")],
    limit: Limit = 50,
    cursor: Cursor = None,
) -> SheetPage:
    return sheet_page(await _built(context, report_id), sheet_id, limit, cursor)


@router.get(
    "/reports/{reportId}/file",
    operation_id="downloadReportFile",
    response_model=None,
    summary="Download a report as a PDF",
    description="Renders or reads the cached PDF of a built report, light or dark. Needs reports.read.",
)
async def download(
    context: Reader,
    request: Request,
    report_id: ReportId,
    format: Annotated[Literal["xlsx", "pdf"], Query(description="The file's format.")],
    theme: Annotated[Literal["light", "dark"], Query(description="A PDF's look.")] = "light",
) -> Response:
    runtime: StorageRuntime | None = request.app.state.storage
    if runtime is None:
        raise ProblemError(UNAVAILABLE)
    async with context.transaction() as session:
        row = await repository.get_report(session, report_id)
        if row is None or row["structure"] is None:
            raise ProblemError(NOT_FOUND)
        await repository.audit(
            session, "report.downloaded", f"delivery.report:{report_id}", {"format": format, "theme": theme}
        )
    name = UNSAFE.sub("", str(row["title"])).strip() or "report"
    if format == "xlsx":
        data = await files.xlsx_for(runtime.storage, context.workspace_id, row)
        return Response(
            data,
            media_type=XLSX_TYPE,
            headers={"Content-Disposition": f'attachment; filename="{name}.xlsx"'},
        )
    data = await files.pdf_for(runtime.storage, context.workspace_id, row, theme)
    return Response(
        data,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{name}.pdf"'},
    )


# The report routes: list, create, read, sheet pages and the PDF download, each behind its capability.
