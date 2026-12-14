from collections.abc import Iterable, Sequence
from dataclasses import dataclass
from datetime import date, datetime, timedelta
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.analysis.runs.schemas import PartialMark, StaleMark
from cellscribe.modules.intake.service import FileExpectation, file_expectations, freshness


@dataclass(frozen=True)
class Marks:
    stale: StaleMark | None
    expectations: dict[date, list[FileExpectation]]


def partial_mark(items: Sequence[FileExpectation], load_id: UUID | None) -> PartialMark | None:
    wanted = [each for each in items if not each.paused and each.expected_daily]
    expected = sum(each.expected_daily or 0 for each in wanted)
    loaded = sum(min(each.files_loaded, each.expected_daily or 0) for each in wanted)
    if load_id is None or expected < 1 or loaded >= expected:
        return None
    return PartialMark(files_loaded=loaded, files_expected=expected, load_id=load_id)


async def stale_mark(session: AsyncSession, now: datetime) -> StaleMark | None:
    fresh = await freshness(session)
    if fresh.last_file_at is None or now - fresh.last_file_at <= timedelta(hours=fresh.hours):
        return None
    return StaleMark(last_file_at=fresh.last_file_at, usual_at=fresh.usual_at)


async def gather_marks(session: AsyncSession, days: Iterable[date], now: datetime) -> Marks:
    expectations = {day: await file_expectations(session, day) for day in sorted(set(days))}
    return Marks(await stale_mark(session, now), expectations)


# The marks read from intake's service: partial for a run's day, stale by intake's own freshness rule.
