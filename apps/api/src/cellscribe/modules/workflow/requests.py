from datetime import UTC, datetime, timedelta
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.ids import uuid7
from cellscribe.modules.workflow import repository
from cellscribe.modules.workflow.reasons import DEFAULT_HOURS, HOURS

NEXT_AGENT = text(
    "UPDATE workflow.complaint_rota SET last_assigned_at = now() WHERE user_id = ("
    "SELECT user_id FROM workflow.complaint_rota ORDER BY last_assigned_at NULLS FIRST, position, user_id "
    "LIMIT 1 FOR UPDATE) RETURNING user_id"
)


async def request_approval(
    session: AsyncSession, subject_type: str, subject_id: UUID, content_hash: str, requested_by: UUID | None
) -> tuple[UUID, bool]:
    waiting = await repository.pending_of(session, subject_type, subject_id)
    if waiting is not None:
        await session.execute(repository.REHASH, {"id": waiting.id, "hash": content_hash})
        return waiting.id, False
    remind, expire = HOURS.get(subject_type, DEFAULT_HOURS)
    now = datetime.now(UTC)
    approval_id = uuid7()
    await session.execute(
        repository.INSERT,
        {
            "id": approval_id,
            "type": subject_type,
            "subject": subject_id,
            "hash": content_hash,
            "by": requested_by,
            "expires": now + timedelta(hours=expire),
            "remind": now + timedelta(hours=remind),
        },
    )
    return approval_id, True


async def next_care_agent(session: AsyncSession) -> UUID | None:
    found = await session.scalar(NEXT_AGENT)
    return found if isinstance(found, UUID) else None


# Asking for an approval, or moving a waiting one to a newer hash, and the rota's next care agent (P67).
