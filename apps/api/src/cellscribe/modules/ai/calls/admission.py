from dataclasses import dataclass
from decimal import Decimal
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.ai.calls import failover, limits, repository, spend
from cellscribe.modules.ai.calls.failover import Route
from cellscribe.modules.ai.calls.runtime import ModelRuntime
from cellscribe.modules.ai.calls.types import (
    BudgetHeldError,
    BudgetStoppedError,
    CallRequest,
    RateHeldError,
    SpendMeter,
)


@dataclass(frozen=True)
class Admission:
    cached: str | None
    served: bool
    held: RateHeldError | None
    route: Route
    meter: SpendMeter
    budget: Decimal | None


def refuse_on_budget(meter: SpendMeter, holdable: bool) -> None:
    if meter.state == "stopped":
        raise BudgetStoppedError(meter.resets_at)
    if meter.state == "over" and holdable:
        raise BudgetHeldError(meter.resets_at)


async def admit(
    session: AsyncSession, runtime: ModelRuntime, workspace_id: UUID, request: CallRequest, key: str
) -> Admission:
    cached = await repository.cached_output(session, key)
    budget, served, region = await limits.read_limits(session, runtime, request)
    meter = await spend.read_meter(session, budget, runtime.settings.currency)
    route = Route(runtime.gateway)
    held: RateHeldError | None = None
    if cached is None and served:
        refuse_on_budget(meter, request.holdable)
        held = await limits.take_call(session, workspace_id, runtime.settings.rate_workspace)
        if held is None:
            chosen = await failover.choose(session, runtime, region)
            if chosen is None:
                held = limits.held_for(limits.REGION_HOLD_SECONDS)
            else:
                route = chosen
                held = await limits.take_provider(session, route.gateway, runtime.settings.rate_platform)
    return Admission(cached, served, held, route, meter, budget)


# What a call needs before it may run: the cache, the budget, the region, the rate limits and the route.
