from datetime import date
from decimal import ROUND_HALF_EVEN, Decimal

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.ai.service import Fact, Packet
from cellscribe.modules.knowledge.questions.understand import Typed
from cellscribe.modules.normalisation import service as normalisation
from cellscribe.modules.normalisation.service import KpiSetting

NOT_CHECKED = "Alarms and the change register are not part of this answer."
MAX_FACTS = 40
PLACES = 1


def fact_of(key: str, kind: str, value: float, where: tuple[KpiSetting, int, date]) -> Fact:
    kpi, cell, day = where
    exact = Decimal(str(value)).quantize(Decimal(1).scaleb(-PLACES), rounding=ROUND_HALF_EVEN)
    return Fact.model_validate(
        {
            "key": key,
            "kind": kind,
            "value": exact,
            "unit": kpi.unit,
            "precision": PLACES,
            "scope": f"cells:{cell}/slot:{kpi.slot}",
            "period": day.isoformat(),
        }
    )


async def facts_of_day(
    session: AsyncSession, typed: Typed, day: date, kpis: dict[int, KpiSetting]
) -> list[Fact]:
    cells, slots = list(typed.cells.values()), list(typed.slots)
    values = await normalisation.day_values(session, day, slots, cells)
    bases = await normalisation.baselines_for_day(session, day, slots, cells)
    stamp = day.strftime("%Y%m%d")
    found: list[Fact] = []
    for row in values:
        for slot in slots:
            kpi, taken = kpis[slot], row.slots.get(slot)
            where = (kpi, row.cell_id, day)
            if taken is not None and taken.val is not None:
                found.append(fact_of(f"value_{row.cell_id}_{slot}_{stamp}", "kpi_value", taken.val, where))
            base = bases.get((row.cell_id, slot))
            if base is not None and base.median is not None:
                found.append(fact_of(f"normal_{row.cell_id}_{slot}_{stamp}", "baseline", base.median, where))
    return found


async def typed_packet(session: AsyncSession, typed: Typed) -> Packet:
    kpis = {each.slot: each for each in await normalisation.kpi_catalogue(session)}
    facts: list[Fact] = []
    for day in typed.days:
        facts.extend(await facts_of_day(session, typed, day, kpis))
    shown = ", ".join(each.isoformat() for each in typed.days)
    return Packet(
        facts=tuple(facts[:MAX_FACTS]),
        identifiers=tuple(typed.cells),
        dates=tuple(each.isoformat() for each in typed.days),
        data_used=(f"KPI values of the named cells for {shown}", "The cell's normal from the days before"),
        not_checked=(NOT_CHECKED,),
    )


# Builds a packet for a question that names cells and days: each cell's value and normal per KPI and day.
