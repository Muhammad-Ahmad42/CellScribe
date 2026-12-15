import hashlib
import json
import time
from dataclasses import dataclass
from decimal import Decimal
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from cellscribe.core.ids import uuid7
from cellscribe.core.tenancy import open_transaction
from cellscribe.integrations.model_gateway.types import ModelCallError, ModelRequest
from cellscribe.modules.ai.calls import crossing, failover, limits, repository, spend
from cellscribe.modules.ai.calls.admission import Admission, admit
from cellscribe.modules.ai.calls.failover import Route
from cellscribe.modules.ai.calls.repository import CallRow
from cellscribe.modules.ai.calls.runtime import ModelRuntime
from cellscribe.modules.ai.calls.types import CallRequest, CallResult, Outcome, SpendMeter

Sessions = async_sessionmaker[AsyncSession]


def digest(value: str) -> str:
    return hashlib.sha256(value.encode()).hexdigest()


def request_hash(request: CallRequest, model: str) -> str:
    parts = [model, request.prompt_version, request.packet_hash, request.system, request.prompt]
    return digest(json.dumps([*parts, request.schema], sort_keys=True))


@dataclass(frozen=True)
class Found:
    outcome: Outcome
    output: str | None = None
    tokens: tuple[int, int] = (0, 0)
    latency_ms: int = 0
    error_code: str | None = None
    cache_hit: bool = False
    version: str | None = None


def build_row(
    runtime: ModelRuntime, request: CallRequest, key: str, found: Found, route: Route | None = None
) -> CallRow:
    gateway = route.gateway if route is not None else runtime.gateway
    paid = found.outcome == "ok" and not found.cache_hit
    cost = runtime.cost(*found.tokens, model=gateway.model) if paid else Decimal(0)
    output = found.output
    return CallRow(
        uuid7(),
        request.purpose,
        gateway.provider,
        gateway.model,
        found.version,
        request.prompt_version,
        found.outcome,
        found.tokens[0],
        found.tokens[1],
        found.latency_ms,
        cost,
        request.note_id,
        request.prompt,
        output,
        request.facts_packet_id,
        request.attempt,
        key,
        digest(output) if output is not None else None,
        found.error_code,
        found.cache_hit,
        request.agent_run_id,
    )


def detail_of(row: CallRow, request: CallRequest, route: Route | None = None) -> dict[str, object]:
    return {
        "failover": route is not None and route.failover,
        "purpose": row.purpose,
        "provider": row.provider,
        "model": row.model,
        "model_version": row.model_version,
        "prompt_version": row.prompt_version,
        "outcome": row.outcome,
        "cache_hit": row.cache_hit,
        "request_hash": row.request_hash,
        "output_hash": row.output_hash,
        "packet_hash": request.packet_hash,
        "attempt": row.attempt,
        "tokens_in": row.tokens_in,
        "tokens_out": row.tokens_out,
        "cost": str(row.cost),
        "error_code": row.error_code,
    }


async def record(
    sessions: Sessions,
    workspace_id: UUID,
    row: CallRow,
    request: CallRequest,
    admitted: tuple[Admission, ModelRuntime] | None = None,
) -> CallResult:
    route = None if admitted is None else admitted[0].route
    async with open_transaction(sessions, workspace_id=workspace_id, user_id=None) as session:
        await repository.insert_call(session, row, detail_of(row, request, route))
        if admitted is not None and not row.cache_hit:
            admission, runtime = admitted
            if row.error_code != limits.REGION_REFUSED:
                await failover.report(session, admission.route, row.outcome, row.error_code, row.latency_ms)
            currency = runtime.settings.currency
            await crossing.announce_crossing(session, admission.meter, admission.budget, currency)
    return CallResult(row.output_text, row.outcome, row.cost, row.cache_hit, row.error_code)


async def invoke(runtime: ModelRuntime, request: CallRequest, key: str, route: Route) -> CallRow:
    started = time.monotonic()
    try:
        asked = ModelRequest(request.system, request.prompt, request.schema, limits.output_cap(request))
        reply = await route.gateway.complete(asked)
    except ModelCallError as failure:
        outcome: Outcome = "timeout" if failure.code == "timeout" else "error"
        spent = int((time.monotonic() - started) * 1000)
        found = Found(outcome, latency_ms=spent, error_code=failure.code)
        return build_row(runtime, request, key, found, route)
    found = Found(
        "ok", reply.text, (reply.tokens_in, reply.tokens_out), reply.latency_ms, version=reply.model_version
    )
    return build_row(runtime, request, key, found, route)


async def metered_call(
    sessions: Sessions, runtime: ModelRuntime, workspace_id: UUID, request: CallRequest
) -> CallResult:
    key = request_hash(request, runtime.gateway.model)
    async with open_transaction(sessions, workspace_id=workspace_id, user_id=None) as session:
        admitted = await admit(session, runtime, workspace_id, request, key)
    if admitted.cached is not None:
        found = Found("ok", admitted.cached, cache_hit=True)
    elif not admitted.served:
        found = Found("error", error_code=limits.REGION_REFUSED)
    elif admitted.held is not None:
        raise admitted.held
    else:
        row = await invoke(runtime, request, key, admitted.route)
        return await record(sessions, workspace_id, row, request, (admitted, runtime))
    row = build_row(runtime, request, key, found)
    return await record(sessions, workspace_id, row, request, (admitted, runtime))


async def spend_meter(
    sessions: Sessions, runtime: ModelRuntime, workspace_id: UUID, budget: Decimal | None = None
) -> SpendMeter:
    async with open_transaction(sessions, workspace_id=workspace_id, user_id=None) as session:
        stored, _ = await repository.workspace_limits(session)
        chosen = budget or stored or runtime.settings.daily_budget
        return await spend.read_meter(session, chosen, runtime.settings.currency)


# The metered call: cache, budget, one model call, then one short transaction to record it.
