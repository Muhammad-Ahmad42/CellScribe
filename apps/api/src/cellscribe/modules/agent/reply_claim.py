from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.agent import audit
from cellscribe.modules.agent.reply_repository import ReplyRow

STARTED = "reply.send_started"
RETURNED = "reply.send_returned"
QUESTION_STARTED = "question.send_started"
QUESTION_RETURNED = "question.send_returned"
LAST = text(
    "SELECT action FROM audit.event WHERE workspace_id = core.current_workspace() AND target = :target "
    "AND action IN (:started, :returned) ORDER BY seq DESC LIMIT 1"
)


async def claim_target(
    session: AsyncSession, run_id: UUID, target: str, marks: tuple[str, str] = (STARTED, RETURNED)
) -> bool:
    last = await session.scalar(LAST, {"target": target, "started": marks[0], "returned": marks[1]})
    if last == marks[0]:
        return False
    await audit.record(session, run_id, marks[0], target, {"target": target})
    return True


async def give_back_target(
    session: AsyncSession, run_id: UUID, target: str, code: str, marks: tuple[str, str] = (STARTED, RETURNED)
) -> None:
    await audit.record(session, run_id, marks[1], target, {"target": target, "code": code})


async def claim(session: AsyncSession, reply: ReplyRow) -> bool:
    target = f"agent.reply:{reply.id}"
    if await session.scalar(LAST, {"target": target, "started": STARTED, "returned": RETURNED}) == STARTED:
        return False
    await audit.record(session, reply.run_id, STARTED, target, {"reply_id": str(reply.id)})
    return True


async def give_back(session: AsyncSession, reply: ReplyRow, code: str) -> None:
    detail: dict[str, object] = {"reply_id": str(reply.id), "code": code}
    await audit.record(session, reply.run_id, RETURNED, f"agent.reply:{reply.id}", detail)


# The send claims for replies and questions: a started mark that only a temporary failure takes back.
