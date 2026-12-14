from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.agent import audit
from cellscribe.modules.agent.reply_repository import ReplyRow

STARTED = "reply.send_started"
RETURNED = "reply.send_returned"
LAST = text(
    "SELECT action FROM audit.event WHERE workspace_id = core.current_workspace() AND target = :target "
    "AND action IN ('reply.send_started', 'reply.send_returned') ORDER BY seq DESC LIMIT 1"
)


async def claim(session: AsyncSession, reply: ReplyRow) -> bool:
    target = f"agent.reply:{reply.id}"
    if await session.scalar(LAST, {"target": target}) == STARTED:
        return False
    await audit.record(session, reply.run_id, STARTED, target, {"reply_id": str(reply.id)})
    return True


async def give_back(session: AsyncSession, reply: ReplyRow, code: str) -> None:
    detail: dict[str, object] = {"reply_id": str(reply.id), "code": code}
    await audit.record(session, reply.run_id, RETURNED, f"agent.reply:{reply.id}", detail)


# The reply send's claim: a started mark in the audit trail that only a temporary failure takes back.
