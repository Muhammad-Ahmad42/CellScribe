from datetime import timedelta
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

EXPIRY_AFTER = timedelta(hours=24)
WAITING = text(
    "SELECT waiting_on FROM agent.agent_run WHERE id = :id AND state = 'waiting' AND finished_at IS NULL "
    "FOR UPDATE"
)
UNANSWERED = text(
    "SELECT 1 FROM agent.agent_run r WHERE r.id = :id AND r.state IN ('waiting', 'clarifying') "
    "AND r.finished_at IS NULL AND r.asked_at IS NOT NULL "
    "AND NOT EXISTS (SELECT 1 FROM agent.agent_run c WHERE c.parent_run_id = r.id)"
)
SCHEDULE = text(
    "SELECT core.enqueue_job('clarification_expiry', CAST(:payload AS jsonb), :dedupe, now() + :after)"
)


MARK_ASKED = text(
    "UPDATE agent.agent_run SET asked_at = now(), question_message_id = :question WHERE id = :id "
    "AND state = 'clarifying' AND finished_at IS NULL AND asked_at IS NULL"
)


async def mark_asked(session: AsyncSession, run_id: UUID, question_id: str | None = None) -> bool:
    done = await session.execute(MARK_ASKED, {"id": run_id, "question": question_id})
    return getattr(done, "rowcount", 0) == 1


async def waiting_on(session: AsyncSession, run_id: UUID) -> str | None:
    found = await session.scalar(WAITING, {"id": run_id})
    return None if found is None else str(found)


async def unanswered(session: AsyncSession, run_id: UUID) -> bool:
    return await session.scalar(UNANSWERED, {"id": run_id}) is not None


async def schedule_expiry(session: AsyncSession, run_id: UUID) -> None:
    values = {
        "payload": f'{{"run_id": "{run_id}"}}',
        "dedupe": f"clarification_expiry:{run_id}",
        "after": EXPIRY_AFTER,
    }
    await session.execute(SCHEDULE, values)


# SQL of the resume and expiry jobs: the wait a run is in, an unanswered question and the expiry's schedule.
