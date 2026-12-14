from collections import defaultdict
from dataclasses import dataclass
from datetime import date, timedelta

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.delivery.packs.calc import CellDrag, KpiResult, KpiRule, drags, judge, per_cell
from cellscribe.modules.normalisation import service as normalisation


@dataclass(frozen=True)
class KpiFigures:
    result: KpiResult
    cells: list[CellDrag]
    total: int


async def rules_with_thresholds(session: AsyncSession) -> list[KpiRule]:
    found = await normalisation.kpi_catalogue(session)
    return [
        KpiRule(each.slot, each.code, each.name, each.unit, each.better, each.agg, float(each.target))
        for each in sorted(found, key=lambda one: one.slot)
        if each.target is not None
    ]


async def collect(session: AsyncSession, first: date, last: date, rules: list[KpiRule]) -> list[KpiFigures]:
    slots = [each.slot for each in rules]
    daily: dict[int, dict[int, list[float]]] = {slot: defaultdict(list) for slot in slots}
    seen: dict[int, set[date]] = {slot: set() for slot in slots}
    days = (last - first).days + 1
    for offset in range(days):
        day = first + timedelta(days=offset)
        for row in await normalisation.day_values(session, day, slots):
            for slot, value in row.slots.items():
                if value.val is not None:
                    daily[slot][row.cell_id].append(float(value.val))
                    seen[slot].add(day)
    found: list[KpiFigures] = []
    for rule in rules:
        values = per_cell(daily[rule.slot], rule.agg)
        result = judge(rule, values, len(seen[rule.slot]), days)
        pulling = drags(rule, values) if result.status != "not_enough_data" else []
        found.append(KpiFigures(result, pulling, len(pulling)))
    return found


async def cell_names(session: AsyncSession, cells: list[int]) -> dict[int, str]:
    return {key: each.name for key, each in (await normalisation.cell_names(session, cells)).items()}


# The pack's reads through normalisation: KPIs with thresholds, and each KPI's period figures by cell.
