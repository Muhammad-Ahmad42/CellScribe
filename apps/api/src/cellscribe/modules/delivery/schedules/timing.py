from datetime import UTC, date, datetime, time, timedelta
from zoneinfo import ZoneInfo

WEEK = 7
SEARCH_DAYS = 40


def _matches(cadence: str, day: date, weekday: int | None, month_day: int | None) -> bool:
    if cadence == "daily":
        return True
    if cadence == "weekly":
        return day.isoweekday() == weekday
    return day.day == month_day


def next_due(
    cadence: str, at_local: time, days: tuple[int | None, int | None], zone: ZoneInfo, after: datetime
) -> datetime:
    first = after.astimezone(zone).date()
    for offset in range(SEARCH_DAYS):
        day = first + timedelta(days=offset)
        if not _matches(cadence, day, *days):
            continue
        moment = datetime.combine(day, at_local, tzinfo=zone).astimezone(UTC)
        if moment > after:
            return moment
    raise ValueError("no due time within 40 days")


def period_for(cadence: str, due_day: date) -> tuple[date, date]:
    if cadence == "daily":
        yesterday = due_day - timedelta(days=1)
        return yesterday, yesterday
    if cadence == "weekly":
        return due_day - timedelta(days=WEEK), due_day - timedelta(days=1)
    last = due_day.replace(day=1) - timedelta(days=1)
    return last.replace(day=1), last


# When a schedule is next due in a zone, and the days its report covers.
