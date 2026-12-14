from dataclasses import dataclass
from datetime import date
from typing import Literal
from uuid import UUID

ImpactUnit = Literal["failed", "drops", "users"]
FactKind = Literal["kpi_value", "baseline"]
CellSlot = tuple[int, int]


@dataclass(frozen=True)
class Baseline:
    cell_id: int
    slot: int
    window_end: date
    days_used: int
    median: float | None
    p10: float | None
    p90: float | None
    mad: float | None


@dataclass(frozen=True)
class SeriesPoint:
    day: date
    value: float | None
    missing: str | None
    low: float | None
    high: float | None


@dataclass(frozen=True)
class KpiImpact:
    slot: int
    impact_unit: ImpactUnit | None
    attempt_noun: str | None
    user_note: str | None
    users_slot: int | None


@dataclass(frozen=True)
class FactSource:
    cell_id: int
    slot: int
    day: date
    load_id: UUID
    file_name: str
    file_row: int


@dataclass(frozen=True)
class FactKey:
    kind: FactKind
    cell_id: int
    slot: int
    day: date


# Types normalisation hands to analysis: baselines, series points, KPI impacts, fact sources and fact keys.
