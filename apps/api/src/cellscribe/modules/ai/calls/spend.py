from datetime import date, datetime, time, timedelta
from decimal import Decimal
from zoneinfo import ZoneInfo

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.workspace_basics import workspace_basics
from cellscribe.modules.ai.calls import repository
from cellscribe.modules.ai.calls.types import SpendMeter, SpendState

HOLD_AT = Decimal("1.0")
STOP_AT = Decimal("1.2")


def day_bounds(zone: ZoneInfo, now: datetime | None = None) -> tuple[date, datetime, datetime]:
    moment = (now or datetime.now(zone)).astimezone(zone)
    today = moment.date()
    start = datetime.combine(today, time.min, tzinfo=zone)
    return today, start, datetime.combine(today + timedelta(days=1), time.min, tzinfo=zone)


def state_of(spent: Decimal, budget: Decimal | None) -> SpendState:
    if budget is None or budget <= 0:
        return "no_budget"
    if spent >= budget * STOP_AT:
        return "stopped"
    return "over" if spent >= budget * HOLD_AT else "within"


async def read_meter(
    session: AsyncSession, budget: Decimal | None, currency: str, now: datetime | None = None
) -> SpendMeter:
    basics = await workspace_basics(session)
    day, start, end = day_bounds(ZoneInfo(basics.time_zone), now)
    spent = await repository.spent_between(session, start, end)
    state = state_of(spent, budget)
    if budget is None or state in ("within", "no_budget"):
        return SpendMeter(day, spent, budget, currency, state, end)
    held = await repository.held_job_count(session)
    passed = await repository.passed_budget_at(session, start, end, budget)
    return SpendMeter(day, spent, budget, currency, state, end, held, passed)


# The spend meter: the workspace's day total of call costs against its budget, in the workspace's zone.
