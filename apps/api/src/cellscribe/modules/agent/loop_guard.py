from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.agent import closing
from cellscribe.modules.agent.ports import Ports
from cellscribe.modules.agent.types import RunRow

CODE = "loop_guard"
ACTION = "agent_run.loop_guard"
SENDER_RUNS_PER_DAY = 5
RECENT = text(
    "SELECT message_id FROM agent.agent_run WHERE thread_id = :thread AND id <> :run "
    "AND started_at > now() - interval '24 hours' ORDER BY started_at DESC LIMIT 50"
)


async def _from_same_sender(
    session: AsyncSession, ports: Ports, thread: UUID, run: RunRow, sender: str
) -> int:
    rows = (await session.execute(RECENT, {"thread": thread, "run": run.id})).all()
    same = 0
    for (message_id,) in rows:
        earlier = await ports.inbox.read(session, message_id)
        if earlier is not None and earlier.from_addr.strip().lower() == sender:
            same += 1
    return same


async def close_if_automatic(session: AsyncSession, ports: Ports, run: RunRow) -> bool:
    inbound = await ports.inbox.read(session, run.message_id)
    if inbound is None:
        return False
    flooding = False
    if not inbound.automatic:
        sender = inbound.from_addr.strip().lower()
        flooding = await _from_same_sender(session, ports, run.thread_id, run, sender) >= SENDER_RUNS_PER_DAY
    if not (inbound.automatic or flooding):
        return False
    return await closing.end(session, run.id, "closed", CODE, ACTION)


# The loop guard: an automatic message, or a sender's sixth run in a day, closes before any model call.
