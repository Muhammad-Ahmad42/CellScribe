from collections.abc import Mapping
from dataclasses import dataclass
from uuid import UUID

from sqlalchemy import bindparam, text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.events.outbox import OutboxEvent, append_event
from cellscribe.core.events.registry import EventType
from cellscribe.core.jobs import repository as jobs

AUDIT = text(
    "INSERT INTO audit.event (workspace_id, actor, action, target, detail) VALUES "
    "(core.current_workspace(), coalesce(core.current_user_id()::text, 'system'), :action, :target, :detail)"
).bindparams(bindparam("detail", type_=JSONB()))


async def write_audit(session: AsyncSession, action: str, target: str, detail: Mapping[str, object]) -> None:
    await session.execute(AUDIT, {"action": action, "target": target, "detail": dict(detail)})


async def announce(session: AsyncSession, kind: EventType, approval_id: UUID) -> None:
    await append_event(session, OutboxEvent(kind, "approval", str(approval_id)))


async def enqueue_decision(
    session: AsyncSession, job_kind: str, approval_id: UUID, payload: Mapping[str, object]
) -> int:
    return await jobs.enqueue(session, job_kind, payload, f"{job_kind}:{approval_id}")


@dataclass(frozen=True)
class Decided:
    approval_id: UUID
    subject_type: str
    subject_id: UUID
    outcome: str
    decided_by: UUID | None
    reason_code: str | None
    content_hash: str


def decision_payload(found: Decided, key: str) -> dict[str, object]:
    return {
        "approval_id": str(found.approval_id),
        key: str(found.subject_id),
        "subject_id": str(found.subject_id),
        "outcome": found.outcome,
        "decided_by": None if found.decided_by is None else str(found.decided_by),
        "reason_code": found.reason_code,
        "content_hash": found.content_hash,
    }


# The writes beside a decision: its job, its outbox event and its audit event, in the caller's transaction.
