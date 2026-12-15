from datetime import UTC, datetime, timedelta
from decimal import Decimal
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.rate_limits import Rule, take
from cellscribe.integrations.model_gateway.factory import serves_region
from cellscribe.integrations.model_gateway.types import Gateway
from cellscribe.modules.ai.calls import repository
from cellscribe.modules.ai.calls.failover import subject_of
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
REGION_HOLD_SECONDS = 60


def output_cap(request: CallRequest) -> int:
    return OUTPUT_CAPS.get(request.purpose, 1000)


async def read_limits(
    session: AsyncSession, runtime: ModelRuntime, request: CallRequest
) -> tuple[Decimal | None, bool, str | None]:
    stored, region = await repository.workspace_limits(session)
    budget = request.workspace_budget or stored or runtime.settings.daily_budget
    served = not runtime.production or serves_region(runtime.settings.regions, region)
    return budget, served, region


def held_for(retry_after: int) -> RateHeldError:
    return RateHeldError(datetime.now(UTC) + timedelta(seconds=retry_after))


async def take_call(
    session: AsyncSession, workspace_id: UUID, per_minute: int | None = None
) -> RateHeldError | None:
    rules = CALL_RULES if per_minute is None else (Rule("model_call_minute", per_minute, 60), CALL_RULES[1])
    for rule in rules:
        verdict = await take(session, rule, str(workspace_id))
        if not verdict.allowed:
            return held_for(verdict.retry_after)
    return None


async def take_provider(
    session: AsyncSession, gateway: Gateway, per_minute: int | None
) -> RateHeldError | None:
    if per_minute is None:
        return None
    verdict = await take(session, Rule("model_provider_minute", per_minute, 60), subject_of(gateway))
    return None if verdict.allowed else held_for(verdict.retry_after)


# What bounds a model call: the output cap per purpose, the workspace's budget and region, and its call rate.
