from datetime import UTC, date, datetime, time
from zoneinfo import ZoneInfo

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

FALLBACK = "UTC"
ZONE_ON = text(
    "SELECT COALESCE((SELECT z.time_zone FROM core.workspace_zone z "
    "WHERE z.workspace_id = core.current_workspace() AND z.effective_on <= :day "
    "ORDER BY z.effective_on DESC LIMIT 1), "
    "(SELECT b.time_zone FROM core.current_workspace_basics() b), 'UTC')"
)
CHANGE_DAYS = text(
    "SELECT z.effective_on FROM core.workspace_zone z "
    "WHERE z.workspace_id = core.current_workspace() AND z.effective_on BETWEEN :first AND :last "
    "ORDER BY z.effective_on"
)


async def zone_on(session: AsyncSession, day: date) -> ZoneInfo:
    name = await session.scalar(ZONE_ON, {"day": day})
    return ZoneInfo(str(name or FALLBACK))


async def change_days(session: AsyncSession, first: date, last: date) -> frozenset[date]:
    rows = await session.scalars(CHANGE_DAYS, {"first": first, "last": last})
    return frozenset(rows)


def day_start(day: date, zone: ZoneInfo) -> datetime:
    return datetime.combine(day, time(0), tzinfo=zone).astimezone(UTC)


def local_day(moment: datetime, zone: ZoneInfo) -> date:
    if moment.utcoffset() is None:
        raise ValueError("a moment must be timezone-aware")
    return moment.astimezone(zone).date()


# The zone in force on a day (latest change on or before it, else the workspace's, else UTC) and day bounds.
