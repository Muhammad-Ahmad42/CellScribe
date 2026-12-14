from datetime import date
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, Path, Query

from cellscribe.core.access.workspace import WorkspaceContext, require
from cellscribe.core.authz.capabilities import Capability
from cellscribe.modules.normalisation.series import service
from cellscribe.modules.normalisation.series.rules import SeriesQuery
from cellscribe.modules.normalisation.series.schemas import CODE, CellSeries

router = APIRouter(tags=["worklist"])


def series_query(
    cell_id: Annotated[int, Path(ge=1, le=2_147_483_647, description="The cell's compact key.")],
    kpi: Annotated[str, Query(pattern=CODE, description="The KPI's code.")],
    first: Annotated[date, Query(alias="from", description="The first day, in the workspace's zone.")],
    last: Annotated[date, Query(alias="to", description="The last day, in the workspace's zone.")],
    grain: Annotated[Literal["day", "hour"], Query(description="By day; hour is not available yet.")] = "day",
) -> SeriesQuery:
    return SeriesQuery(cell_id, kpi, first, last, grain)


@router.get(
    "/cells/{cell_id}/series",
    operation_id="getCellSeries",
    response_model=CellSeries,
    summary="Get one KPI's values for a cell over a period",
    description=(
        "One point per day, oldest first, each with the cell's normal range; a missing value is null. "
        "A period covers at most 366 days and the hour grain is not available yet. Needs kpis.read."
    ),
)
async def get_cell_series(
    context: Annotated[WorkspaceContext, Depends(require(Capability.KPIS_READ))],
    query: Annotated[SeriesQuery, Depends(series_query)],
) -> CellSeries:
    return await service.read_series(context, query)


# The getCellSeries route, composed into normalisation's router.
