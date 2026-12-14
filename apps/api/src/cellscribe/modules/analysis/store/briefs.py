from dataclasses import dataclass
from datetime import date
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.analysis.models import RunRow
from cellscribe.modules.analysis.store import runs


@dataclass(frozen=True)
class RunBrief:
    run_id: UUID
    day: date
    state: str
    scope_kind: str
    health_score: int | None
    cell_count: int
    superseded: bool


def brief_of(row: RunRow) -> RunBrief:
    return RunBrief(
        row.id,
        row.day,
        row.state,
        row.scope_kind,
        row.health_score,
        row.cell_count,
        row.superseded_by is not None,
    )


async def get_run_brief(session: AsyncSession, run_id: UUID) -> RunBrief | None:
    found = await runs.get_run(session, run_id)
    return None if found is None else brief_of(found)


async def day_runs(session: AsyncSession, day: date) -> list[RunBrief]:
    return [brief_of(each) for each in await runs.runs_of_day(session, day)]


# A run in short for other modules: its day, state, scope, health and whether a newer run replaced it.
