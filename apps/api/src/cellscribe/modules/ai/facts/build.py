from datetime import date
from decimal import ROUND_HALF_EVEN, Decimal
from typing import NamedTuple
from uuid import UUID

from sqlalchemy import RowMapping
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.problems import NOT_FOUND, ProblemError
from cellscribe.modules.ai.types import Fact, Packet
from cellscribe.modules.analysis import service as analysis
from cellscribe.modules.normalisation import service as normalisation
from cellscribe.modules.normalisation.service import KpiSetting

PLACEHOLDERS = ("{cell}", "{site}", "{kpi}")
NOT_CHECKED = "Alarms and the change register are not part of this packet."


def scope_of(cells: list[int], slot: int) -> str:
    return f"cells:{','.join(str(each) for each in sorted(cells))}/slot:{slot}"


def number(value: object, precision: int) -> Decimal:
    return Decimal(str(value)).quantize(Decimal(1).scaleb(-precision), rounding=ROUND_HALF_EVEN)


class Spec(NamedTuple):
    unit: str
    precision: int
    cell: int
    slot: int


class Builder:
    def __init__(self, day: date, loads: dict[int, tuple[str, ...]]) -> None:
        self.day = day
        self.loads = loads
        self.facts: dict[str, Fact] = {}

    def add(self, key: str, kind: str, value: object, spec: Spec) -> None:
        if value is None or key in self.facts:
            return
        self.facts[key] = Fact.model_validate(
            {
                "key": key,
                "kind": kind,
                "value": number(value, spec.precision),
                "unit": spec.unit,
                "precision": spec.precision,
                "scope": scope_of([spec.cell], spec.slot),
                "period": self.day.isoformat(),
                "loads": self.loads.get(spec.slot, ()),
            }
        )


def _kpi_facts(build: Builder, row: RowMapping, kpi: KpiSetting, noun: str | None) -> None:
    cell, slot = row["cell_id"], row["slot"]
    pct = Spec(kpi.unit, 1, cell, slot)
    build.add("value", "kpi_value", row["value"], pct)
    build.add("normal", "baseline", row["baseline"], pct)
    build.add("band_low", "baseline", row["band_low"], pct)
    build.add("band_high", "baseline", row["band_high"], pct)
    build.add("gap", "aggregate", row["gap"], pct)
    build.add("baseline_days", "count", row["baseline_days"], Spec("days", 0, cell, slot))
    build.add("lowest_in_days", "count", row["lowest_in_days"], Spec("days", 0, cell, slot))
    build.add("failed", "count", row["failed"], Spec("failed", 0, cell, slot))
    build.add("attempts", "count", row["attempts"], Spec(noun or "attempts", 0, cell, slot))
    build.add("users", "count", row["users"], Spec("users", 0, cell, slot))


def _cause_facts(build: Builder, cause: RowMapping, row: RowMapping, by_code: dict[str, KpiSetting]) -> None:
    confidence = round(float(cause["probability"]) * 100)
    build.add("cause_confidence", "aggregate", confidence, Spec("%", 0, row["cell_id"], row["slot"]))
    for each in (cause["evidence"] or {}).get("conditions") or []:
        kpi = by_code.get(str(each.get("kpi"))) if isinstance(each, dict) else None
        if kpi is None:
            continue
        spec = Spec(kpi.unit, 1, row["cell_id"], kpi.slot)
        build.add(f"evidence_{kpi.code}", "kpi_value", each.get("actual"), spec)
        build.add(f"evidence_{kpi.code}_limit", "aggregate", each.get("limit"), spec)


async def issue_packet(session: AsyncSession, issue_id: UUID) -> Packet:
    row = await analysis.issue_row(session, issue_id)
    if row is None:
        raise ProblemError(NOT_FOUND)
    catalogue = await normalisation.kpi_catalogue(session, with_retired=True)
    kpis = {each.slot: each for each in catalogue}
    impacts = await normalisation.kpi_impacts(session)
    cells, day = [row["cell_id"]], row["day"]
    causes = await analysis.cause_rows(session, issue_id)
    slots = {row["slot"], *(k.slot for k in catalogue if causes and _wanted(causes[0], k))}
    sources = await normalisation.fact_sources(session, day, cells, sorted(slots))
    loads: dict[int, tuple[str, ...]] = {slot: (str(src.load_id),) for (_, slot), src in sources.items()}
    build = Builder(day, loads)
    impact = impacts.get(row["slot"])
    _kpi_facts(build, row, kpis[row["slot"]], impact.attempt_noun if impact else None)
    if causes:
        _cause_facts(build, causes[0], row, {each.code: each for each in catalogue})
    return _packet(build, day, bool(row["not_enough_data"]))


def _wanted(cause: RowMapping, kpi: KpiSetting) -> bool:
    return any(
        isinstance(c, dict) and c.get("kpi") == kpi.code
        for c in (cause["evidence"] or {}).get("conditions") or []
    )


def _packet(build: Builder, day: date, thin: bool) -> Packet:
    used = (f"KPI values of the cell for {day.isoformat()}", "The cell's normal from the days before")
    missed = (NOT_CHECKED, *(("Too few days of history for a reliable normal.",) if thin else ()))
    return Packet(
        facts=tuple(build.facts.values()),
        identifiers=PLACEHOLDERS,
        dates=(day.isoformat(),),
        data_used=used,
        not_checked=missed,
    )


# Builds an issue's packet from analysis's issue and normalisation's catalogue; names stay placeholders.
