from dataclasses import dataclass

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.normalisation import service as normalisation
from cellscribe.modules.normalisation.service import CellName, KpiImpact, KpiSetting


@dataclass(frozen=True)
class Lookups:
    kpis: dict[int, KpiSetting]
    impacts: dict[int, KpiImpact]
    cells: dict[int, CellName]


async def lookups_for(session: AsyncSession, cells: list[int]) -> Lookups:
    kpis = {each.slot: each for each in await normalisation.kpi_catalogue(session, with_retired=True)}
    impacts = await normalisation.kpi_impacts(session)
    names = await normalisation.cell_names(session, sorted(set(cells))) if cells else {}
    return Lookups(kpis, impacts, names)


# The names a read needs from normalisation: the KPI catalogue, its impact fields and the cells.
