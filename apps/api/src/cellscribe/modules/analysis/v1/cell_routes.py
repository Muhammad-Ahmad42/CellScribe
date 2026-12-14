from datetime import date
from typing import Annotated

from fastapi import APIRouter, Depends, Path, Query, Response

from cellscribe.core.access.workspace import WorkspaceContext, require
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.etags import etag
from cellscribe.core.releases import FlagName
from cellscribe.modules.analysis.v1 import (
    cell_events,
    cell_history,
    cell_neighbours,
    cell_service,
    kpi_summary,
)
from cellscribe.modules.analysis.v1.cell_schemas import (
    CellDetail,
    CellEventPage,
    CellIssuePage,
    CellNeighbours,
    EventsQuery,
    KpiSummary,
)

router = APIRouter(tags=["network"])
CellReader = Annotated[
    WorkspaceContext, Depends(require(Capability.CELLS_READ, release=FlagName.WEB_WORKSPACE))
]
Cells = Annotated[WorkspaceContext, Depends(require(Capability.CELLS_READ))]
IssueReader = Annotated[WorkspaceContext, Depends(require(Capability.ISSUES_READ))]
KpiReader = Annotated[
    WorkspaceContext, Depends(require(Capability.KPIS_READ, release=FlagName.WEB_WORKSPACE))
]
CellId = Annotated[int, Path(alias="cellId", ge=1, description="The cell's compact key.")]
Limit = Annotated[int, Query(ge=1, le=200, description="How many items a page holds.")]
Cursor = Annotated[str | None, Query(min_length=1, description="The next_cursor of the page before.")]


@router.get(
    "/cells/{cellId}",
    operation_id="getCell",
    response_model=CellDetail,
    summary="Get one cell",
    description=(
        "A cell with its site, groups, state on the latest analysed day and that day's issues. The ETag is "
        "the cell's version. Behind web_workspace. Needs cells.read; a field engineer's cell that is not "
        "assigned answers 403."
    ),
)
async def get_cell(context: CellReader, response: Response, cell_id: CellId) -> CellDetail:
    found = await cell_service.get_cell(context, cell_id)
    response.headers["ETag"] = etag(found.version)
    return found


@router.get(
    "/cells/{cellId}/issues",
    operation_id="listCellIssues",
    response_model=CellIssuePage,
    summary="List a cell's past issues with their verdicts",
    description=(
        "Newest first, each with its cause, the latest verdict and its triage state. "
        "Needs issues.read and cells.read."
    ),
    dependencies=[Depends(require(Capability.ISSUES_READ))],
)
async def list_cell_issues(
    context: Cells, cell_id: CellId, limit: Limit = 50, cursor: Cursor = None
) -> CellIssuePage:
    return await cell_history.list_cell_issues(context, cell_id, cursor, limit)


@router.get(
    "/cells/{cellId}/neighbours",
    operation_id="listCellNeighbours",
    response_model=CellNeighbours,
    summary="List a cell's neighbours, handover and findings",
    description="The neighbour list on a day, handover to each and the day's findings. Needs cells.read.",
)
async def list_cell_neighbours(
    context: Cells,
    cell_id: CellId,
    day: Annotated[date | None, Query(description="The day, YYYY-MM-DD in the workspace's zone.")] = None,
) -> CellNeighbours:
    return await cell_neighbours.list_cell_neighbours(context, cell_id, day)


@router.get(
    "/cells/{cellId}/events",
    operation_id="listCellEvents",
    response_model=CellEventPage,
    summary="List what changed on a cell over a period",
    description="Changes, alarms and KPI drops, newest first, at most 90 days. Needs cells.read.",
)
async def list_cell_events(
    context: Cells, cell_id: CellId, query: Annotated[EventsQuery, Query()]
) -> CellEventPage:
    days, page = (query.first, query.last), (query.cursor, query.limit)
    return await cell_events.list_cell_events(context, cell_id, days, page)


@router.get(
    "/kpis/summary",
    operation_id="getKpiSummary",
    response_model=KpiSummary,
    summary="Get the workspace's key KPIs",
    description="Home's key KPIs for the latest day. Behind web_workspace. Needs kpis.read.",
)
async def get_kpi_summary(context: KpiReader) -> KpiSummary:
    return await kpi_summary.get_kpi_summary(context)


# The cell routes of D5 and Home: one cell, its issues, neighbours and events, and the key KPIs.
