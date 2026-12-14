from dataclasses import dataclass
from datetime import date, timedelta
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.analysis import service as analysis
from cellscribe.modules.analysis.service import WorstCell

MAX_ROWS_PER_DAY = 500


@dataclass(frozen=True)
class DayRun:
    day: date
    run_id: UUID
    health_score: int | None
    cell_count: int


async def run_of(session: AsyncSession, run_id: UUID) -> DayRun | None:
    found = await analysis.get_run_brief(session, run_id)
    if found is None or found.state != "done" or found.scope_kind != "day":
        return None
    return DayRun(found.day, found.run_id, found.health_score, found.cell_count)


async def day_runs(session: AsyncSession, first: date, last: date) -> list[DayRun]:
    found: list[DayRun] = []
    for offset in range((last - first).days + 1):
        day = first + timedelta(days=offset)
        for each in await analysis.day_runs(session, day):
            if each.state == "done" and each.scope_kind == "day" and not each.superseded:
                found.append(DayRun(day, each.run_id, each.health_score, each.cell_count))
    return found


async def worst_cells(session: AsyncSession, day: date) -> list[WorstCell]:
    return await analysis.rank_worst_cells(session, day, MAX_ROWS_PER_DAY)


# Delivery's one window on analysis: a day's finished run and its worst cells, read through analysis.
