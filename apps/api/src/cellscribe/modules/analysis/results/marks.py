from datetime import UTC, date, datetime, timedelta
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.workspace_basics import workspace_basics
from cellscribe.modules.analysis.results.issue_schemas import PartialMark, StaleMark
from cellscribe.modules.intake.service import file_expectations, loads_for_days

LOOK_BACK_DAYS = 30


async def stale_mark(session: AsyncSession, now: datetime | None = None) -> StaleMark | None:
    moment = now or datetime.now(UTC)
    spans = await loads_for_days(session, moment.date() - timedelta(days=LOOK_BACK_DAYS), moment.date())
    stamps = [each.finished_at for each in spans if each.finished_at is not None]
    if not stamps:
        return None
    last = max(stamps)
    if moment - last <= timedelta(hours=(await workspace_basics(session)).stale_hours):
        return None
    usual = [
        each.usual_arrival
        for each in await file_expectations(session, last.date())
        if each.usual_arrival is not None
    ]
    return StaleMark(last_file_at=last, usual_at=min(usual).strftime("%H:%M") if usual else None)


async def partial_mark(session: AsyncSession, day: date) -> PartialMark | None:
    spans = await loads_for_days(session, day, day)
    items = [
        each for each in await file_expectations(session, day) if not each.paused and each.expected_daily
    ]
    expected = sum(each.expected_daily or 0 for each in items)
    loaded = sum(min(each.files_loaded, each.expected_daily or 0) for each in items)
    if not spans or expected < 1 or loaded >= expected:
        return None
    return PartialMark(files_loaded=loaded, files_expected=expected, load_id=spans[0].load_id)


async def first_load(session: AsyncSession, day: date) -> UUID | None:
    spans = await loads_for_days(session, day, day)
    return spans[0].load_id if spans else None


# The marks of a read: stale when no file arrived within the limit, partial when fewer files loaded.
