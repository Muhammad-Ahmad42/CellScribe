from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.normalisation import service as normalisation
from cellscribe.modules.normalisation.catalogue_schemas import KpiSetting


async def kpis(session: AsyncSession) -> dict[int, KpiSetting]:
    return {each.slot: each for each in await normalisation.kpi_catalogue(session)}


async def group_name(session: AsyncSession, group_id: UUID) -> str | None:
    found = await normalisation.group_cells(session, group_id)
    return None if found is None else found.name


def limit_text(value: float, unit: str) -> str:
    shown = f"{value:g}"
    return f"{shown}{unit}" if unit == "%" else f"{shown} {unit}"


async def rule_label(session: AsyncSession, group_id: UUID, slot: int, operator: str, limit: float) -> str:
    group = await group_name(session, group_id) or "A group"
    kpi = (await kpis(session)).get(slot)
    if kpi is None:
        return f"{group} · a retired KPI {operator} {limit:g}"
    return f"{group} · {kpi.name} {operator} {limit_text(limit, kpi.unit)}"


# Names from normalisation's catalogue for alert rules: group and KPI names and a rule's label.
