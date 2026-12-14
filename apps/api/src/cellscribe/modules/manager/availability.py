from datetime import date

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.modules.manager.schemas import KpiRef, MissingReason
from cellscribe.modules.manager.schemas_overview import AvailabilityFigure
from cellscribe.modules.normalisation import service as normalisation
from cellscribe.modules.normalisation.service import KpiSetting

DECIMALS = 3
NO_READING = "No availability reading for this day"


def below(value: float | None, target: float | None, better: str) -> bool:
    if value is None or target is None:
        return False
    return value < target if better == "higher" else value > target


def figure_of(kpi: KpiSetting, trend: list[float | None]) -> AvailabilityFigure:
    value = trend[-1] if trend else None
    return AvailabilityFigure(
        kpi=KpiRef(code=kpi.code, name=kpi.name, unit=kpi.unit, better=kpi.better),
        value=value,
        missing_reason=None if value is not None else MissingReason(code="not_scored_yet", text=NO_READING),
        target=kpi.target,
        below_target=below(value, kpi.target, kpi.better),
        trend=trend,
    )


async def availability_read(context: WorkspaceContext, days: list[date]) -> AvailabilityFigure | None:
    if not days:
        return None
    async with context.transaction() as session:
        found = [each for each in await normalisation.kpi_catalogue(session) if each.agg == "availability"]
        if not found:
            return None
        trend: list[float | None] = []
        for day in days:
            cells = await normalisation.day_values(session, day, [found[0].slot])
            seen = [slot.val for cell in cells for slot in cell.slots.values() if slot.val is not None]
            trend.append(round(sum(seen) / len(seen), DECIMALS) if seen else None)
    return figure_of(found[0], trend)


# The availability card: the workspace's availability KPI averaged over its cells for each day.
