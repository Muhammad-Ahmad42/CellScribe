import re
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.agent import audit, closing
from cellscribe.modules.agent.ports import Ports
from cellscribe.modules.agent.types import Inbound

ANSWERED = "answered"
IDS = re.compile(r"<[^<>\s]+>")
ASKED_RUNS = text(
    "SELECT id, message_id, question_message_id FROM agent.agent_run WHERE thread_id = :thread "
    "AND state = 'clarifying' AND finished_at IS NULL AND asked_at IS NOT NULL "
    "AND question_message_id IS NOT NULL AND message_id <> :message"
)


async def question_for(session: AsyncSession, ports: Ports, inbound: Inbound) -> UUID | None:
    if inbound.automatic or inbound.gate != "pass":
        return None
    named = set(IDS.findall(inbound.references))
    rows = (
        (await session.execute(ASKED_RUNS, {"thread": inbound.thread_id, "message": inbound.message_id}))
        .mappings()
        .all()
    )
    for each in rows:
        if str(each["question_message_id"]) not in named:
            continue
        asked = await ports.inbox.read(session, each["message_id"])
        if asked is not None and asked.from_addr.strip().lower() == inbound.from_addr.strip().lower():
            return UUID(str(each["id"]))
    return None


async def close_answered(session: AsyncSession, parent_id: UUID, child_id: UUID) -> bool:
    if not await closing.end(session, parent_id, "closed", ANSWERED, "agent_run.answered"):
        return False
    detail: dict[str, object] = {"child_run_id": str(child_id)}
    await audit.record(
        session, parent_id, "agent_run.answer_received", f"agent.agent_run:{parent_id}", detail
    )
    return True


# M7 answers: finds the asked run an inbound message answers (same thread, same sender, the question's ID).
