from collections.abc import Mapping, Sequence
from dataclasses import dataclass, replace

from cellscribe.modules.analysis.engine import severity
from cellscribe.modules.analysis.engine.detect import Detection, Normal, detect
from cellscribe.modules.analysis.engine.impact import Counts, counts, score, weight
from cellscribe.modules.analysis.schemas import Severity
from cellscribe.modules.normalisation.analysis_types import Baseline, CellSlot, KpiImpact
from cellscribe.modules.normalisation.service import CellValues, SlotValue

OUTAGE_FLAG = 1


@dataclass(frozen=True)
class KpiView:
    slot: int
    code: str
    name: str
    unit: str
    better: str
    agg: str
    weight_slot: int | None
    alarm_at: float | None


@dataclass(frozen=True)
class Candidate:
    cell_id: int
    slot: int
    value: float
    median: float | None
    band_low: float | None
    band_high: float | None
    days_used: int
    gap: float | None
    impact: float
    counts: Counts
    not_enough_data: bool
    severity: Severity
    severity_reason: str
    rank: int = 0


def normal_of(found: Baseline | None) -> Normal:
    if found is None:
        return Normal(None, None, None, None, 0)
    return Normal(found.median, found.p10, found.p90, found.mad, found.days_used)


def candidate_of(
    cell: CellValues, kpi: KpiView, found: Detection, normal: Normal, impact: KpiImpact | None
) -> Candidate:
    reading = cell.slots[kpi.slot]
    factor = weight(kpi.agg, kpi.weight_slot, reading, cell.slots)
    level, reason = severity.from_deviation(found.z)
    return Candidate(
        cell_id=cell.cell_id,
        slot=kpi.slot,
        value=float(reading.val) if reading.val is not None else 0.0,
        median=normal.median,
        band_low=normal.p10,
        band_high=normal.p90,
        days_used=normal.days_used,
        gap=found.gap,
        impact=score(found.reach, factor),
        counts=counts(impact, kpi.better, reading, cell.slots),
        not_enough_data=found.not_enough_data,
        severity=level,
        severity_reason=reason,
    )


def compare(
    values: Sequence[CellValues],
    baselines: Mapping[CellSlot, Baseline],
    kpis: Sequence[KpiView],
    impacts: Mapping[int, KpiImpact],
) -> list[Candidate]:
    found: list[Candidate] = []
    for cell in values:
        if cell.flags & OUTAGE_FLAG:
            continue
        for kpi in kpis:
            reading = cell.slots.get(kpi.slot, SlotValue(None, None, None))
            normal = normal_of(baselines.get((cell.cell_id, kpi.slot)))
            hit = detect(reading.val, normal, kpi.better, kpi.alarm_at)
            if hit is not None:
                found.append(candidate_of(cell, kpi, hit, normal, impacts.get(kpi.slot)))
    return ranked(found)


def ranked(items: Sequence[Candidate]) -> list[Candidate]:
    ordered = sorted(items, key=lambda each: (-each.impact, each.cell_id, each.slot))
    return [replace(each, rank=position) for position, each in enumerate(ordered, start=1)]


# Compare a day's values with each cell's normal: the issues found, with impact, counts, severity and rank.
