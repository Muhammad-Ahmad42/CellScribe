from collections.abc import Mapping, Sequence
from dataclasses import dataclass
from decimal import ROUND_HALF_UP, Decimal

NOT_ENOUGH = "Too few days of data in the period"
NO_DATA = "No data in the period"
MAX_CELLS = 500


@dataclass(frozen=True)
class KpiRule:
    slot: int
    code: str
    name: str
    unit: str
    better: str
    agg: str
    threshold: float


@dataclass(frozen=True)
class KpiResult:
    rule: KpiRule
    result: float | None
    gap: float | None
    status: str
    reason: str | None


@dataclass(frozen=True)
class CellDrag:
    cell_id: int
    value: float
    drag: float


def rounded(value: float, places: int) -> float:
    step = Decimal(1).scaleb(-places)
    return float(Decimal(str(value)).quantize(step, rounding=ROUND_HALF_UP))


def cell_value(values: Sequence[float], agg: str) -> float:
    if agg == "sum":
        return sum(values)
    if agg == "max":
        return max(values)
    if agg == "min":
        return min(values)
    return sum(values) / len(values)


def per_cell(daily: Mapping[int, Sequence[float]], agg: str) -> dict[int, float]:
    return {cell: cell_value(values, agg) for cell, values in daily.items() if values}


def days_needed(days: int) -> int:
    return max(1, (days + 1) // 2)


def judge(rule: KpiRule, cells: Mapping[int, float], days_with_data: int, days: int) -> KpiResult:
    if not cells:
        return KpiResult(rule, None, None, "not_enough_data", NO_DATA)
    if days_with_data < days_needed(days):
        return KpiResult(rule, None, None, "not_enough_data", NOT_ENOUGH)
    result = rounded(sum(cells.values()) / len(cells), 1)
    gap = rounded(result - rule.threshold if rule.better == "higher" else rule.threshold - result, 1)
    return KpiResult(rule, result, gap, "meets" if gap >= 0 else "below", None)


def drags(rule: KpiRule, cells: Mapping[int, float]) -> list[CellDrag]:
    if not cells:
        return []
    average = sum(cells.values()) / len(cells)
    found: list[CellDrag] = []
    for cell, value in cells.items():
        off = average - value if rule.better == "higher" else value - average
        if off > 0:
            found.append(CellDrag(cell, rounded(value, 1), rounded(off / len(cells), 2)))
    found.sort(key=lambda each: (-each.drag, each.cell_id))
    return found


# The pack's arithmetic: a cell's value for the period, a KPI's result and gap, and each cell's drag.
