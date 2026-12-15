from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.jobs import repository as queue
from cellscribe.modules.agent import repository
from cellscribe.modules.agent.reply_repository import ReplyRow

NOTIFY = "notify"
HAND_OVER_CODES = frozenset({"low_confidence", "hand_over_rule", "outside_sender", "no_answer"})


async def hand_over(session: AsyncSession, message_id: UUID, email_type: str | None) -> None:
    payload = {"event": "hand_over", "email_id": str(message_id), "email_type": email_type}
    await queue.enqueue(session, NOTIFY, payload, f"{NOTIFY}:hand_over:{message_id}")


async def send_failed(
    session: AsyncSession, reply_id: UUID, email_type: str | None, attempts: int, approver_id: UUID | None
) -> None:
    payload = {
        "event": "reply_send_failed",
        "reply_id": str(reply_id),
        "email_type": email_type,
        "attempts": attempts,
        "approver_id": None if approver_id is None else str(approver_id),
    }
    await queue.enqueue(session, NOTIFY, payload, f"{NOTIFY}:reply_send_failed:{reply_id}")


ATTEMPTS = text("SELECT attempts, max_attempts FROM core.job_status(ARRAY[CAST(:id AS bigint)])")


async def job_attempts(session: AsyncSession, job_id: int) -> tuple[int, int]:
    found = (await session.execute(ATTEMPTS, {"id": job_id})).first()
    return (1, 1) if found is None else (int(found[0]), int(found[1]))


async def reply_failed(session: AsyncSession, reply: ReplyRow, attempts: int) -> None:
    run = await repository.get_run(session, reply.run_id)
    await send_failed(session, reply.id, None if run is None else run.email_type, attempts, None)


async def run_handed_over(session: AsyncSession, run_id: UUID) -> None:
    run = await repository.get_run(session, run_id)
    if run is not None:
        await hand_over(session, run.message_id, run.email_type)


# The agent's notify jobs for delivery: a hand-over to a person and a reply whose send finally failed.
