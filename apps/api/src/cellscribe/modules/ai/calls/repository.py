from dataclasses import dataclass
from datetime import datetime
from decimal import Decimal
from typing import Any
from uuid import UUID

from sqlalchemy import bindparam, text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.ai.calls.types import Outcome

SPENT = text(
    "SELECT COALESCE(sum(cost), 0) FROM ai.model_call "
    "WHERE workspace_id = core.current_workspace() AND created_at >= :since AND created_at < :until"
)
CACHED = text(
    "SELECT output_text FROM ai.model_call WHERE workspace_id = core.current_workspace() "
    "AND request_hash = :hash AND outcome = 'ok' AND cache_hit = false AND output_text IS NOT NULL "
    "AND text_removed_at IS NULL AND created_at > now() - interval '90 days' "
    "ORDER BY created_at DESC LIMIT 1"
)
INSERT = text(
    "INSERT INTO ai.model_call (id, workspace_id, purpose, provider, model, model_version, prompt_version, "
    "outcome, tokens_in, tokens_out, latency_ms, cost, note_id, prompt_text, output_text, facts_packet_id, "
    "attempt, request_hash, output_hash, error_code, cache_hit, agent_run_id) "
    "VALUES (:id, core.current_workspace(), :purpose, :provider, :model, :model_version, :prompt_version, "
    ":outcome, :tokens_in, :tokens_out, :latency_ms, :cost, :note_id, :prompt_text, :output_text, "
    ":facts_packet_id, :attempt, :request_hash, :output_hash, :error_code, :cache_hit, :agent_run_id)"
)
AUDIT = text(
    "INSERT INTO audit.event (workspace_id, actor, action, target, detail) "
    "VALUES (core.current_workspace(), :actor, 'model.called', :target, :detail)"
).bindparams(bindparam("detail", type_=JSONB()))
PASSED = text(
    "SELECT min(t.created_at) FROM (SELECT created_at, sum(cost) OVER (ORDER BY created_at, id) AS running "
    "FROM ai.model_call WHERE workspace_id = core.current_workspace() "
    "AND created_at >= :since AND created_at < :until) t WHERE t.running >= :budget"
)
HELD = text("SELECT core.held_job_count()")
LIMITS = text("SELECT ai_daily_budget AS budget, data_region FROM core.current_workspace_ai()")


@dataclass(frozen=True)
class CallRow:
    id: UUID
    purpose: str
    provider: str
    model: str
    model_version: str | None
    prompt_version: str
    outcome: Outcome
    tokens_in: int
    tokens_out: int
    latency_ms: int
    cost: Decimal
    note_id: UUID | None
    prompt_text: str | None
    output_text: str | None
    facts_packet_id: UUID | None
    attempt: int
    request_hash: str
    output_hash: str | None
    error_code: str | None
    cache_hit: bool
    agent_run_id: UUID | None = None

    def values(self) -> dict[str, Any]:
        return dict(self.__dict__)


async def spent_between(session: AsyncSession, since: datetime, until: datetime) -> Decimal:
    value = await session.scalar(SPENT, {"since": since, "until": until})
    return Decimal(value or 0)


async def passed_budget_at(
    session: AsyncSession, since: datetime, until: datetime, budget: Decimal
) -> datetime | None:
    found = await session.scalar(PASSED, {"since": since, "until": until, "budget": budget})
    return found if isinstance(found, datetime) else None


async def held_job_count(session: AsyncSession) -> int:
    return int(await session.scalar(HELD) or 0)


async def cached_output(session: AsyncSession, request_hash: str) -> str | None:
    value = await session.scalar(CACHED, {"hash": request_hash})
    return value if isinstance(value, str) else None


async def insert_call(session: AsyncSession, row: CallRow, detail: dict[str, object]) -> None:
    await session.execute(INSERT, row.values())
    actor = f"agent:{row.agent_run_id}" if row.agent_run_id else "system"
    await session.execute(AUDIT, {"actor": actor, "target": f"ai.model_call:{row.id}", "detail": detail})


async def workspace_limits(session: AsyncSession) -> tuple[Decimal | None, str | None]:
    row = (await session.execute(LIMITS)).first()
    if row is None:
        return None, None
    return (None if row.budget is None else Decimal(row.budget)), row.data_region


# The metered call's SQL: the day's spend, the 90-day cache lookup, and the call row with its audit event.
