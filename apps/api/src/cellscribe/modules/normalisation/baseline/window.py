from dataclasses import dataclass
from datetime import date, datetime, timedelta

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.zones import change_days, day_start, zone_on

WINDOW_DAYS = 28


@dataclass(frozen=True)
class Window:
    end: date
    stamps: tuple[datetime, ...]


async def stamps_between(session: AsyncSession, first: date, last: date) -> dict[date, datetime]:
    if last < first:
        return {}
    days = [first + timedelta(days=offset) for offset in range((last - first).days + 1)]
    if not await change_days(session, first + timedelta(days=1), last):
        zone = await zone_on(session, first)
        return {day: day_start(day, zone) for day in days}
    return {day: day_start(day, await zone_on(session, day)) for day in days}


async def window_before(session: AsyncSession, day: date) -> Window:
    first, last = day - timedelta(days=WINDOW_DAYS), day - timedelta(days=1)
    changed = await change_days(session, first, last)
    stamps = await stamps_between(session, first, last)
    return Window(last, tuple(stamp for each, stamp in stamps.items() if each not in changed))


# The 28 local days before a day, without the days the workspace's zone changed, as UTC day starts.
