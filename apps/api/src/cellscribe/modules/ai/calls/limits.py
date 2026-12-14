from datetime import UTC, datetime, timedelta
from decimal import Decimal
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.rate_limits import Rule, take
from cellscribe.integrations.model_gateway.factory import serves_region
from cellscribe.modules.ai.calls import repository
from cellscribe.modules.ai.calls.runtime import ModelRuntime
from cellscribe.modules.ai.calls.types import CallRequest, Purpose, RateHeldError

OUTPUT_CAPS: dict[Purpose, int] = {
    "note": 1500,
    "summary": 1000,
    "classify": 300,
    "extract": 1000,
    "plan": 1000,
    "draft": 1500,
    "answer": 1000,
}
CALL_RULES = (Rule("model_call_minute", 30, 60), Rule("model_call_hour", 400, 3600))
REGION_REFUSED = "region_not_served"


def output_cap(request: CallRequest) -> int:
    return OUTPUT_CAPS.get(request.purpose, 1000)


async def read_limits(
    session: AsyncSession, runtime: ModelRuntime, request: CallRequest
) -> tuple[Decimal | None, bool]:
    stored, region = await repository.workspace_limits(session)
    budget = request.workspace_budget or stored or runtime.settings.daily_budget
    served = not runtime.production or serves_region(runtime.settings.regions, region)
    return budget, served


async def take_call(session: AsyncSession, workspace_id: UUID) -> RateHeldError | None:
    for rule in CALL_RULES:
        verdict = await take(session, rule, str(workspace_id))
        if not verdict.allowed:
            return RateHeldError(datetime.now(UTC) + timedelta(seconds=verdict.retry_after))
    return None


# What bounds a model call: the output cap per purpose, the workspace's budget and region, and its call rate.
