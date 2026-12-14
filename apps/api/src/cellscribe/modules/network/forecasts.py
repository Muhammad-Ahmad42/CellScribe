from dataclasses import dataclass
from datetime import timedelta
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.authz.capabilities import Capability
from cellscribe.modules.network import forecast_repository, repository, trend
from cellscribe.modules.network.common import GroupRef, withheld
from cellscribe.modules.network.cursor import decode_row, next_cursor
from cellscribe.modules.network.filters import group_ref
from cellscribe.modules.network.forecast_repository import ForecastRow
from cellscribe.modules.network.forecast_schemas import (
    Forecast,
    ForecastCell,
    ForecastKpi,
    ForecastPage,
    Trend,
)
from cellscribe.modules.normalisation import service as normalisation
from cellscribe.modules.normalisation.catalogue_schemas import KpiSetting
from cellscribe.modules.normalisation.lookups import CellName


@dataclass(frozen=True)
class ForecastQuery:
    group: UUID | None
    cell_id: int | None
    limit: int
    cursor: str | None


@dataclass(frozen=True)
class Lookups:
    names: dict[int, CellName]
    groups: dict[int, list[GroupRef]]
    kpis: dict[int, KpiSetting]


async def _lookups(session: AsyncSession, rows: list[ForecastRow]) -> Lookups:
    ids = [row.cell_id for row in rows]
    links = await repository.groups_of(session, ids)
    groups: dict[int, list[GroupRef]] = {}
    for link in links:
        ref = GroupRef.model_validate({"id": link.id, "name": link.name, "kind": link.kind})
        groups.setdefault(link.cell_id, []).append(ref)
    kpis = {each.slot: each for each in await normalisation.kpi_catalogue(session)}
    return Lookups(await normalisation.cell_names(session, ids), groups, kpis)


async def _forecast(session: AsyncSession, row: ForecastRow, look: Lookups) -> Forecast | None:
    name, kpi = look.names.get(row.cell_id), look.kpis.get(row.slot)
    if name is None or kpi is None:
        return None
    first = row.for_day - timedelta(days=trend.WEEKS * 7 - 1)
    found = trend.read(
        await normalisation.cell_series(session, row.cell_id, row.slot, first, row.for_day), row.for_day
    )
    limit = kpi.alarm_at if kpi.alarm_at is not None else kpi.target
    days = row.days_to_limit
    weeks = None if days is None else round(days / 7, 1)
    reached = None if days is None else row.for_day + timedelta(days=days)
    return Forecast(
        cell=ForecastCell(
            id=name.id,
            name=name.name,
            site=name.site_code or "",
            band=name.band,
            groups=look.groups.get(name.id, []),
        ),
        kpi=ForecastKpi(
            code=kpi.code,
            name=kpi.name,
            unit=kpi.unit,
            direction="falling" if kpi.better == "higher" else "rising",
        ),
        weeks_to_congestion=weeks,
        congestion_on=reached,
        reason=None if days is not None else trend.reason_for(found, row.for_day),
        last_data_on=found.last_data_on,
        now=found.now,
        limit=limit,
        change_per_week=found.change_per_week,
        trend=Trend(grain="week", points=found.weeks),
        projection=[] if weeks is None or reached is None else trend.project(found, weeks, limit, reached),
        next_hour=None,
    )


async def forecasts(session: AsyncSession, context: WorkspaceContext, query: ForecastQuery) -> ForecastPage:
    group = None
    if query.group is not None:
        found = await repository.groups(session, query.group)
        group = found[0] if found else None
    within = None if group is None else list(group.cells)
    if query.cell_id is not None:
        within = [query.cell_id] if within is None or query.cell_id in within else []
    offset = decode_row(query.cursor)
    rows = await forecast_repository.page(session, within, offset, query.limit + 1)
    look = await _lookups(session, rows[: query.limit])
    built = [await _forecast(session, row, look) for row in rows[: query.limit]]
    counted = await forecast_repository.counted(session, within)
    held = Capability.CELLS_READ in context.capabilities
    return ForecastPage(
        data=[each for each in built if each is not None],
        next_cursor=next_cursor(offset, query.limit, len(rows)),
        total=counted.total,
        as_of_day=counted.as_of,
        granularity="daily",
        latest_load_id=None,
        group=group_ref(group),
        partial=None,
        withheld_actions=[]
        if held
        else [withheld("open_cell", Capability.CELLS_READ, "Your role can't open cells.")],
    )


# D8's forecasts: each cell's latest projection with its KPI, weekly trend, path to the limit and groups.
