import dataclasses
import json
import time
from collections.abc import Sequence
from dataclasses import dataclass
from decimal import Decimal
from uuid import UUID

from cellscribe.core.tenancy import open_transaction
from cellscribe.integrations.model_gateway.types import Embedder, ModelCallError
from cellscribe.modules.ai.calls import spend
from cellscribe.modules.ai.calls.admission import refuse_on_budget
from cellscribe.modules.ai.calls.runtime import ModelRuntime
from cellscribe.modules.ai.calls.service import Found, Sessions, build_row, digest, record
from cellscribe.modules.ai.calls.types import CallRequest, Outcome

EMBED_PROMPT_VERSION = "embed-1"
MILLION = Decimal(1_000_000)


@dataclass(frozen=True)
class EmbedResult:
    vectors: list[list[float]]
    outcome: Outcome
    cost: Decimal
    error_code: str | None = None


def embedder_of(runtime: ModelRuntime) -> Embedder:
    gateway = runtime.gateway
    if not isinstance(gateway, Embedder):
        raise ModelCallError("no_embedding")
    return gateway


def embed_cost(runtime: ModelRuntime, model: str, tokens: int) -> Decimal:
    price = runtime.settings.prices.get(model)
    return Decimal(0) if price is None else price.input * tokens / MILLION


async def metered_embed(
    sessions: Sessions,
    runtime: ModelRuntime,
    workspace_id: UUID,
    texts: Sequence[str],
    *,
    query: bool = False,
) -> EmbedResult:
    shape = json.dumps([list(texts), query])
    request = CallRequest("extract", True, digest(shape), EMBED_PROMPT_VERSION, "", "", {})
    async with open_transaction(sessions, workspace_id=workspace_id, user_id=None) as session:
        meter = await spend.read_meter(session, runtime.settings.daily_budget, runtime.settings.currency)
    refuse_on_budget(meter, True)
    started = time.monotonic()
    key = digest(json.dumps([runtime.gateway.model, EMBED_PROMPT_VERSION, shape]))
    try:
        embedder = embedder_of(runtime)
        reply = await embedder.embed(texts, query=query)
    except ModelCallError as failure:
        outcome: Outcome = "timeout" if failure.code == "timeout" else "error"
        spent = int((time.monotonic() - started) * 1000)
        row = build_row(runtime, request, key, Found(outcome, latency_ms=spent, error_code=failure.code))
        await record(sessions, workspace_id, row, request)
        return EmbedResult([], outcome, Decimal(0), failure.code)
    found = Found("ok", None, (reply.tokens_in, 0), reply.latency_ms)
    cost = embed_cost(runtime, reply.model, reply.tokens_in)
    row = dataclasses.replace(build_row(runtime, request, key, found), model=reply.model, cost=cost)
    await record(sessions, workspace_id, row, request)
    return EmbedResult(reply.vectors, "ok", cost)


# Books an embedding call as an `extract` call: budget check, one gateway call, one call row, no text kept.
