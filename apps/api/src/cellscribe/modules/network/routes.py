from datetime import date
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from cellscribe.core.access.checks import check_any_capability
from cellscribe.core.access.workspace import WorkspaceContext, require, support_aware_context
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.releases import FlagName
from cellscribe.modules.network import repository
from cellscribe.modules.network.filters import Filters
from cellscribe.modules.network.forecast_schemas import ForecastPage
from cellscribe.modules.network.forecasts import ForecastQuery, forecasts
from cellscribe.modules.network.heatmap import HeatmapQuery, health, heatmap
from cellscribe.modules.network.params import Cursor, HeatmapParams, Limit, filters
from cellscribe.modules.network.schemas import BandList, HeatmapPage, NetworkHealth, SitePage
from cellscribe.modules.network.sites import SiteQuery, sites

router = APIRouter(tags=["network"])
Reader = Annotated[WorkspaceContext, Depends(require(Capability.CELLS_READ, release=FlagName.WEB_WORKSPACE))]
Forecaster = Annotated[
    WorkspaceContext, Depends(require(Capability.FORECASTS_READ, release=FlagName.WEB_WORKSPACE))
]
Picked = Annotated[Filters, Depends(filters)]


async def bands_context(
    context: Annotated[WorkspaceContext, Depends(support_aware_context)],
) -> WorkspaceContext:
    check_any_capability([Capability.ISSUES_READ, Capability.CELLS_READ], context.capabilities)
    return context


@router.get(
    "/bands",
    operation_id="listBands",
    response_model=BandList,
    tags=["catalogue"],
    summary="List the bands of the workspace's cells",
    description="The distinct bands, by technology then name. Needs issues.read or cells.read.",
)
async def list_bands(context: Annotated[WorkspaceContext, Depends(bands_context)]) -> BandList:
    async with context.transaction() as session:
        return BandList(data=await repository.bands(session))


@router.get(
    "/network-health",
    operation_id="getNetworkHealth",
    response_model=NetworkHealth,
    response_model_by_alias=True,
    summary="Get cells below their normal by group and day",
    description="Home's heatmap card: each group's level by day. Behind web_workspace. Needs cells.read.",
)
async def get_network_health(
    context: Reader, days: Annotated[int, Query(ge=1, le=90, description="Days up to the latest.")] = 14
) -> NetworkHealth:
    async with context.transaction() as session:
        return await health(session, context, days)


@router.get(
    "/network-health/heatmap",
    operation_id="getNetworkHeatmap",
    response_model=HeatmapPage,
    response_model_by_alias=True,
    summary="List groups, or one group's cells, by day against their own normal",
    description="Without group, groups by day; with it, that group's cells. Behind web_workspace.",
)
async def get_heatmap(
    context: Reader, chosen: Picked, asked: Annotated[HeatmapParams, Query()]
) -> HeatmapPage:
    query = HeatmapQuery(asked.to, asked.days, chosen, asked.limit, asked.cursor)
    async with context.transaction() as session:
        return await heatmap(context, session, query)


@router.get(
    "/network-health/sites",
    operation_id="listNetworkSites",
    response_model=SitePage,
    summary="List sites with their cells' states on a day",
    description="The map's sites and the list beside it, worst first. Behind web_workspace.",
)
async def list_sites(
    context: Reader,
    chosen: Picked,
    day: Annotated[date | None, Query(description="The day; the latest analysed day if left out.")] = None,
    limit: Limit = 50,
    cursor: Cursor = None,
) -> SitePage:
    async with context.transaction() as session:
        return await sites(session, context, SiteQuery(day, chosen, limit, cursor))


@router.get(
    "/forecasts",
    operation_id="listForecasts",
    response_model=ForecastPage,
    summary="List cells by weeks until congestion",
    description="Soonest first, cells with no projection last. Behind web_workspace. Needs forecasts.read.",
)
async def list_forecasts(
    context: Forecaster,
    group: Annotated[UUID | None, Query(description="One cell group.")] = None,
    cell_id: Annotated[int | None, Query(ge=1, description="One cell's compact key.")] = None,
    limit: Limit = 50,
    cursor: Cursor = None,
) -> ForecastPage:
    async with context.transaction() as session:
        return await forecasts(session, context, ForecastQuery(group, cell_id, limit, cursor))


# The network routes: bands, network health, the heatmap, sites and forecasts.
