from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.events.outbox import OutboxEvent, append_event
from cellscribe.core.events.registry import EventType


async def job_progress(session: AsyncSession, job_id: int) -> None:
    await append_event(session, OutboxEvent(EventType.JOB_PROGRESS, "job", str(job_id)))


# job.progress for a job whose step or state changed, written in the caller's workspace transaction.
