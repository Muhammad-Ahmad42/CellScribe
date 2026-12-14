from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.events.outbox import OutboxEvent, append_event
from cellscribe.core.events.registry import EventType


async def run_updated(session: AsyncSession, run_id: UUID) -> None:
    await append_event(session, OutboxEvent(EventType.AGENT_RUN_UPDATED, "agent_run", str(run_id)))


async def reply_updated(session: AsyncSession, reply_id: UUID, version: int | None = None) -> None:
    await append_event(session, OutboxEvent(EventType.REPLY_UPDATED, "reply", str(reply_id), version))


async def reply_sent(session: AsyncSession, reply_id: UUID) -> None:
    await append_event(session, OutboxEvent(EventType.REPLY_SENT, "reply", str(reply_id)))


# The agent's live events, each naming a resource by ID only: run updated, reply updated and reply sent.
