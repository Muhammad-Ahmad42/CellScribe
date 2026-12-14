import re
from datetime import date, timedelta
from typing import Any

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.zones import day_start, zone_on
from cellscribe.modules.ai.service import Fact, Packet
from cellscribe.modules.knowledge.answer_schemas import AnswerFact, CellRef, FactPeriod, FactSource
from cellscribe.modules.normalisation import service as normalisation
from cellscribe.modules.normalisation.service import KpiSetting

SCOPE = re.compile(r"^cells:([0-9,]+)/slot:(\d+)$")
LABELS = {
    "value": "{kpi}",
    "normal": "{kpi}, normal",
    "band_low": "{kpi}, lowest normal",
    "band_high": "{kpi}, highest normal",
    "gap": "{kpi}, gap from normal",
    "baseline_days": "Days behind the normal",
    "lowest_in_days": "Days since a lower value",
    "failed": "Failed attempts",
    "attempts": "Attempts",
    "users": "Users affected",
    "cause_confidence": "Leading cause, probability",
}


def where_of(fact: Fact) -> tuple[list[int], int] | None:
    found = SCOPE.match(fact.scope)
    if found is None:
        return None
    return [int(each) for each in found.group(1).split(",")], int(found.group(2))


def label_of(fact: Fact, kpi: KpiSetting | None, day: date) -> str:
    stem = re.sub(r"_\d+_\d+_\d{8}$", "", fact.key)
    template = LABELS.get(stem)
    name = kpi.name if kpi is not None else "KPI"
    text = template.format(kpi=name) if template else f"{name}, {stem.replace('_', ' ')}"
    return f"{text}, {day.strftime('%d %b').lstrip('0')}"


async def period_of(session: AsyncSession, day: date) -> FactPeriod:
    zone = await zone_on(session, day)
    return FactPeriod(grain="day", from_=day_start(day, zone), to=day_start(day + timedelta(days=1), zone))


async def answer_facts(session: AsyncSession, packet: Packet, ids: dict[str, str]) -> list[dict[str, Any]]:
    kpis = {each.slot: each for each in await normalisation.kpi_catalogue(session, with_retired=True)}
    cells = {int(c) for f in packet.facts if (w := where_of(f)) for c in w[0]}
    names = await normalisation.cell_names(session, sorted(cells)) if cells else {}
    built: list[dict[str, Any]] = []
    for fact in packet.facts:
        where = where_of(fact)
        if where is None or fact.key not in ids:
            continue
        day = date.fromisoformat(fact.period)
        cell = names.get(where[0][0]) if len(where[0]) == 1 else None
        sources = await sources_of(session, fact, where, day)
        built.append(
            AnswerFact(
                id=ids[fact.key],
                kind=fact.kind,
                label=label_of(fact, kpis.get(where[1]), day),
                value=float(fact.value),
                unit=fact.unit or None,
                at=None,
                cell=None if cell is None else CellRef(id=cell.id, name=cell.name),
                period=await period_of(session, day),
                sources=sources,
            ).model_dump(mode="json")
        )
    return built


async def sources_of(
    session: AsyncSession, fact: Fact, where: tuple[list[int], int], day: date
) -> list[FactSource]:
    if fact.kind != "kpi_value" or len(where[0]) != 1:
        return []
    found = await normalisation.fact_sources(session, day, where[0], [where[1]])
    source = found.get((where[0][0], where[1]))
    if source is None:
        return []
    return [FactSource(file=source.file_name, row=source.file_row, rows=None, load_id=source.load_id)]


# Builds each answer fact from the packet: label, value, unit, cell, period and the file row it came from.
