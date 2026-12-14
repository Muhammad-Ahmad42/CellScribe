from collections.abc import Mapping, Sequence
from dataclasses import dataclass
from datetime import date, datetime, timedelta
from typing import Literal

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.zones import day_start, local_day, zone_on
from cellscribe.modules.changes import compare, verdict
from cellscribe.modules.changes.common import CellRef
from cellscribe.modules.changes.compare import Grid, Window
from cellscribe.modules.changes.schemas import Verdict
from cellscribe.modules.changes.verification_schemas import Computed, Missing, TimeRange
from cellscribe.modules.normalisation import service as normalisation
from cellscribe.modules.normalisation.catalogue_schemas import KpiSetting
from cellscribe.modules.normalisation.lookups import SlotValue

HOURS_PER_DAY = 24


@dataclass(frozen=True)
class Subject:
    done_at: datetime
    window_days: int
    cell_ids: Sequence[int]
    target_kpi: str | None


@dataclass(frozen=True)
class Decided:
    verdict: Verdict
    computed: Computed
    first: date
    last: date


def _window(done: date, days: int, zone_stamps: Mapping[date, datetime]) -> Window:
    before = [done - timedelta(days=back) for back in range(days, 0, -1)]
    after = [done + timedelta(days=step) for step in range(1, days + 1)]
    return Window(before, after, zone_stamps)


async def _grids(
    session: AsyncSession, window: Window, settings: Sequence[KpiSetting], cells: Sequence[int]
) -> tuple[dict[int, dict[date, dict[int, SlotValue]]], set[date]]:
    slots = [each.slot for each in settings]
    grids: dict[int, dict[date, dict[int, SlotValue]]] = {slot: {} for slot in slots}
    present: set[date] = set()
    for day in [*window.before, *window.after]:
        for row in await normalisation.day_values(session, day, slots, cells):
            present.add(day)
            for slot, value in row.slots.items():
                grids[slot].setdefault(day, {})[row.cell_id] = value
    return grids, present


def _roles(
    settings: Sequence[KpiSetting], target: str | None
) -> list[tuple[KpiSetting, Literal["target", "guard"]]]:
    ordered = sorted(settings, key=lambda each: (each.code != target, each.slot))
    return [(each, "target" if each.code == target else "guard") for each in ordered]


def _counted(setting: KpiSetting, grid: Grid) -> KpiSetting:
    found = any(v.den for day in grid.values() for v in day.values())
    return setting.model_copy(update={"has_counters": setting.has_counters or found})


def _ranges(window: Window, zone_day: Mapping[date, datetime], done: date) -> tuple[TimeRange, TimeRange]:
    ahead = window.after[-1] + timedelta(days=1)
    start = zone_day
    before = TimeRange.model_validate({"from": start[window.before[0]], "to": start[done]})
    after = TimeRange.model_validate({"from": start[window.after[0]], "to": start[ahead]})
    return before, after


async def _windows(session: AsyncSession, subject: Subject) -> tuple[Window, date]:
    zone = await zone_on(session, subject.done_at.date())
    done = local_day(subject.done_at, zone)
    span = [done + timedelta(days=offset) for offset in range(-subject.window_days, subject.window_days + 2)]
    stamps = {day: day_start(day, await zone_on(session, day)) for day in span}
    return _window(done, subject.window_days, stamps), done


async def _cells(session: AsyncSession, cell_ids: Sequence[int]) -> list[CellRef]:
    names = await normalisation.cell_names(session, cell_ids)
    return sorted((CellRef(id=n.id, name=n.name) for n in names.values()), key=lambda each: each.name)


async def decide(session: AsyncSession, subject: Subject) -> Decided:
    window, done = await _windows(session, subject)
    settings = await normalisation.kpi_catalogue(session)
    grids, present = await _grids(session, window, settings, subject.cell_ids)
    cells = await _cells(session, subject.cell_ids)
    kpis, rows, series = [], [], []
    for chosen, role in _roles(settings, subject.target_kpi):
        grid: Grid = grids[chosen.slot]
        setting = _counted(chosen, grid)
        kpis.append(compare.compare_kpi(setting, role, grid, window))
        rows.extend(compare.cell_rows(setting, grid, window, cells))
        series.append(compare.series_of(setting, grid, window))
    days = [*window.before, *window.after]
    missing = len([d for d in days if d not in present]) * HOURS_PER_DAY
    before_range, after_range = _ranges(window, window.stamps, done)
    computed = Computed(
        before_range=before_range,
        after_range=after_range,
        confidence=verdict.confidence_of(kpis, len(present), len(days)),
        kpis=kpis,
        cells=rows,
        series=series,
        counts=verdict.counts_of(kpis),
        partial=Missing(missing_hours=missing) if missing else None,
    )
    return Decided(verdict.verdict_of(kpis), computed, window.before[0], window.after[-1])


# The comparison of a change: windows around the day it was done, each KPI judged, the verdict and its parts.
