from collections.abc import Sequence
from datetime import date, timedelta

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.normalisation.analysis_types import Baseline, CellSlot
from cellscribe.modules.normalisation.baseline import repository
from cellscribe.modules.normalisation.baseline.window import window_before


async def compute_baselines(
    session: AsyncSession,
    day: date,
    slots: Sequence[int],
    cells: Sequence[int] | None = None,
    same_day: bool = False,
) -> dict[CellSlot, Baseline]:
    if not slots or (cells is not None and not cells):
        return {}
    window = await window_before(session, day)
    rows = await repository.compute(session, window, slots, cells, same_day)
    found = {
        (row.cell_id, row.slot): Baseline(
            row.cell_id, row.slot, window.end, row.days_used, row.median, row.p10, row.p90, row.mad
        )
        for row in rows
    }
    for cell in cells or ():
        for slot in slots:
            found.setdefault((cell, slot), Baseline(cell, slot, window.end, 0, None, None, None, None))
    return found


async def baselines_for_day(
    session: AsyncSession, day: date, slots: Sequence[int], cells: Sequence[int] | None = None
) -> dict[CellSlot, Baseline]:
    return await compute_baselines(session, day, slots, cells)


def after(day: date) -> date:
    return day + timedelta(days=1)


# baselines_for_day: the band for a day, written to kpi.baseline only when its window_end is newer.
