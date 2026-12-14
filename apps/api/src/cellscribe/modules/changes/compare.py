from collections.abc import Mapping, Sequence
from dataclasses import dataclass
from datetime import date, datetime
from typing import Literal

from cellscribe.modules.changes import stats
from cellscribe.modules.changes.common import CellRef, KpiRef
from cellscribe.modules.changes.verification_schemas import (
    Result,
    Samples,
    SeriesPoint,
    VerificationCell,
    VerificationKpi,
    VerificationSeries,
)
from cellscribe.modules.normalisation.catalogue_schemas import KpiSetting
from cellscribe.modules.normalisation.lookups import SlotValue

ALPHA = 0.05
TOLERANCE = 0.05
CELL_MOVE = 0.02
MIN_ATTEMPTS = 100
MIN_CELL_DAYS = 3
HOURS_PER_DAY = 24
Grid = Mapping[date, Mapping[int, SlotValue]]


@dataclass(frozen=True)
class Window:
    before: Sequence[date]
    after: Sequence[date]
    stamps: Mapping[date, datetime]


@dataclass(frozen=True)
class Outcome:
    kpi: VerificationKpi
    cells: list[VerificationCell]
    series: VerificationSeries


def is_rate(setting: KpiSetting) -> bool:
    return setting.agg == "ratio" and setting.has_counters


def _scale(setting: KpiSetting) -> float:
    return 100.0 if setting.unit == "%" else 1.0


def pooled(
    setting: KpiSetting, grid: Grid, days: Sequence[date], cells: Sequence[int] | None
) -> tuple[float | None, int]:
    found = [v for d in days for c, v in grid.get(d, {}).items() if cells is None or c in cells]
    if is_rate(setting):
        num = sum(v.num or 0.0 for v in found if v.den)
        den = sum(v.den or 0.0 for v in found if v.den)
        return (num / den * _scale(setting) if den else None), int(den)
    values = [v.val for v in found if v.val is not None]
    return (sum(values) / len(values) if values else None), len(values)


def classify(setting: KpiSetting, before: float | None, after: float | None, significant: bool) -> Result:
    if before is None or after is None:
        return "not_enough_data"
    change = after - before
    relative = abs(change) / abs(before) if before else (0.0 if change == 0 else 1.0)
    if not significant or change == 0:
        return "held"
    if (change > 0) == (setting.better == "higher"):
        return "improved"
    return "worse_within_tolerance" if relative <= TOLERANCE else "worse_beyond_tolerance"


def _tested(setting: KpiSetting, grid: Grid, window: Window) -> tuple[float | None, Samples]:
    rate = is_rate(setting)
    b, n_b = pooled(setting, grid, window.before, None)
    a, n_a = pooled(setting, grid, window.after, None)
    unit: Literal["attempts", "hours"] = "attempts" if rate else "hours"
    scale = 1 if rate else HOURS_PER_DAY
    enough = min(n_b, n_a) >= (MIN_ATTEMPTS if rate else MIN_CELL_DAYS)
    samples = Samples(before=n_b * scale, after=n_a * scale, unit=unit)
    if not enough or b is None or a is None:
        return None, samples
    if rate:
        x_b, x_a = b / _scale(setting) * n_b, a / _scale(setting) * n_a
        return stats.two_proportion(x_b, n_b, x_a, n_a), samples
    levels = [
        [v.val for d in days for v in grid.get(d, {}).values() if v.val is not None]
        for days in (window.before, window.after)
    ]
    return stats.mann_whitney(levels[0], levels[1]), samples


def compare_kpi(
    setting: KpiSetting, role: Literal["target", "guard"], grid: Grid, window: Window
) -> VerificationKpi:
    before, _ = pooled(setting, grid, window.before, None)
    after, _ = pooled(setting, grid, window.after, None)
    p_value, samples = _tested(setting, grid, window)
    enough = p_value is not None
    significant = p_value is not None and p_value < ALPHA
    result = classify(setting, before if enough else None, after if enough else None, significant)
    change = None if not enough or before is None or after is None else round(after - before, 4)
    return VerificationKpi(
        kpi=KpiRef(code=setting.code, name=setting.name, unit=setting.unit, better=setting.better),
        kind="rate" if is_rate(setting) else "level",
        role=role,
        before=None if not enough or before is None else round(before, 4),
        after=None if not enough or after is None else round(after, 4),
        difference=change,
        difference_unit="points" if setting.unit == "%" else setting.unit,
        test="two_proportion" if is_rate(setting) else "mann_whitney",
        p_value=None if p_value is None else round(p_value, 6),
        samples=samples,
        result=result,
    )


def cell_rows(
    setting: KpiSetting, grid: Grid, window: Window, cells: Sequence[CellRef]
) -> list[VerificationCell]:
    rows = []
    for cell in cells:
        before, _ = pooled(setting, grid, window.before, [cell.id])
        after, _ = pooled(setting, grid, window.after, [cell.id])
        moved = before is not None and after is not None and abs(after - before) >= CELL_MOVE * abs(before)
        change = None if before is None or after is None else round(after - before, 4)
        rows.append(
            VerificationCell(
                cell=cell,
                kpi_code=setting.code,
                before=None if before is None else round(before, 4),
                after=None if after is None else round(after, 4),
                difference=change,
                result=classify(setting, before, after, moved),
            )
        )
    return rows


def series_of(setting: KpiSetting, grid: Grid, window: Window) -> VerificationSeries:
    marked: list[tuple[Literal["before", "after"], Sequence[date]]] = [
        ("before", window.before),
        ("after", window.after),
    ]
    points = [
        SeriesPoint(
            period_start=window.stamps[day], value=_round(pooled(setting, grid, [day], None)[0]), window=name
        )
        for name, days in marked
        for day in days
    ]
    average = pooled(setting, grid, window.before, None)[0]
    return VerificationSeries(kpi_code=setting.code, before_average=_round(average), points=points)


def _round(value: float | None) -> float | None:
    return None if value is None else round(value, 4)


# One KPI compared: pooled before and after, the test, the result words, per-cell rows and the day series.
