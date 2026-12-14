from collections.abc import Collection
from dataclasses import dataclass
from datetime import date, timedelta

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.analysis import service as analysis
from cellscribe.modules.analysis.service import WorstCell
from cellscribe.modules.normalisation import service as normalisation

LOOK_BACK_DAYS = 60
ISSUE_LIMIT = 5000
RANK = {"critical": 3, "major": 2, "minor": 1}


@dataclass(frozen=True)
class DayState:
    day: date
    analysed: bool
    issues: tuple[WorstCell, ...] = ()
    with_data: frozenset[int] = frozenset()

    def worst_by_cell(
        self, severities: Collection[str] | None = None, kpi_name: str | None = None
    ) -> dict[int, WorstCell]:
        found: dict[int, WorstCell] = {}
        for each in self.issues:
            if severities and each.severity not in severities:
                continue
            if kpi_name is not None and each.kpi_name != kpi_name:
                continue
            held = found.get(each.cell_id)
            if held is None or RANK.get(each.severity, 0) > RANK.get(held.severity, 0):
                found[each.cell_id] = each
        return found


async def _analysed(session: AsyncSession, day: date) -> bool:
    runs = await analysis.day_runs(session, day)
    return any(r.state == "done" and r.scope_kind == "day" and not r.superseded for r in runs)


async def latest_analysed_day(session: AsyncSession, today: date) -> date | None:
    for back in range(LOOK_BACK_DAYS):
        day = today - timedelta(days=back)
        if await _analysed(session, day):
            return day
    return None


async def day_state(session: AsyncSession, day: date) -> DayState:
    if not await _analysed(session, day):
        return DayState(day, False)
    issues = tuple(await analysis.rank_worst_cells(session, day, ISSUE_LIMIT))
    values = await normalisation.day_values(session, day, [])
    return DayState(day, True, issues, frozenset(v.cell_id for v in values))


async def day_states(session: AsyncSession, days: list[date]) -> dict[date, DayState]:
    return {day: await day_state(session, day) for day in days}


# A day as the network views see it: analysed or not, its issues and the cells that have data.
