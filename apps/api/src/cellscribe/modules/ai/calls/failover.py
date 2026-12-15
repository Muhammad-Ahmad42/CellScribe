from dataclasses import dataclass

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.rate_limits import Rule, bucket, take
from cellscribe.integrations.model_gateway.types import Gateway
from cellscribe.modules.ai.calls.runtime import ModelRuntime

WINDOW_SECONDS = 900
MIN_CALLS = 20
SHARE_PERCENT = 5
SLOW_MS = 20_000
COUNT_ONLY = 1_000_000
CALLS = Rule("model_window_calls", COUNT_ONLY, WINDOW_SECONDS)
FAILED = Rule("model_window_failed", COUNT_ONLY, WINDOW_SECONDS)
SLOW = Rule("model_window_slow", COUNT_ONLY, WINDOW_SECONDS)
SWITCHED = Rule("model_window_switched", COUNT_ONLY, WINDOW_SECONDS)
READ = text(
    "SELECT count FROM core.rate_limit WHERE bucket = :bucket AND window_start = "
    "date_bin(make_interval(secs => CAST(:width AS double precision)), now(), timestamptz 'epoch')"
)


@dataclass(frozen=True)
class Route:
    gateway: Gateway
    failover: bool = False


@dataclass(frozen=True)
class FailoverCounts:
    calls: int
    failed: int
    slow: int
    switched: int


def subject_of(gateway: Gateway) -> str:
    return f"{gateway.provider}/{gateway.model}"


async def count_of(session: AsyncSession, rule: Rule, gateway: Gateway) -> int:
    found = await session.scalar(READ, {"bucket": bucket(rule, subject_of(gateway)), "width": WINDOW_SECONDS})
    return int(found or 0)


async def counts(session: AsyncSession, gateway: Gateway) -> FailoverCounts:
    values = [await count_of(session, each, gateway) for each in (CALLS, FAILED, SLOW, SWITCHED)]
    return FailoverCounts(*values)


def is_unhealthy(found: FailoverCounts) -> bool:
    if found.calls < MIN_CALLS:
        return False
    return found.failed * 100 > found.calls * SHARE_PERCENT or found.slow * 100 > found.calls * SHARE_PERCENT


async def choose(session: AsyncSession, runtime: ModelRuntime) -> Route:
    if runtime.secondary is None or not is_unhealthy(await counts(session, runtime.gateway)):
        return Route(runtime.gateway)
    await take(session, SWITCHED, subject_of(runtime.gateway))
    return Route(runtime.secondary, True)


async def report(session: AsyncSession, route: Route, ok: bool, latency_ms: int) -> None:
    subject = subject_of(route.gateway)
    await take(session, CALLS, subject)
    if not ok:
        await take(session, FAILED, subject)
    if latency_ms > SLOW_MS:
        await take(session, SLOW, subject)


# The provider-wide 15-minute counts behind failover, and when a call goes to the secondary.
