from decimal import Decimal

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.jobs import repository as jobs
from cellscribe.modules.ai.calls import spend
from cellscribe.modules.ai.calls.types import SpendMeter

NOTIFY = "notify"
EVENT = "ai_spend_over"


def payload_of(meter: SpendMeter) -> dict[str, object]:
    return {
        "event": EVENT,
        "day": meter.day.isoformat(),
        "spent": str(meter.spent),
        "budget": None if meter.budget is None else str(meter.budget),
        "currency": meter.currency,
        "held_jobs": meter.held_jobs,
        "passed_at": None if meter.passed_at is None else meter.passed_at.isoformat(),
        "resets_at": meter.resets_at.isoformat(),
    }


async def announce_crossing(
    session: AsyncSession, before: SpendMeter, budget: Decimal | None, currency: str
) -> bool:
    if budget is None or before.state not in ("within", "no_budget"):
        return False
    after = await spend.read_meter(session, budget, currency)
    if after.state not in ("over", "stopped"):
        return False
    key = f"{NOTIFY}:{EVENT}:{after.day.isoformat()}"
    await jobs.enqueue(session, NOTIFY, payload_of(after), key)
    return True


# The first crossing of 100 % in a day: one notify job for M10's ai_spend_over, once a day for the workspace.
