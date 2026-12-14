import re
from collections.abc import Mapping
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.jobs import repository as queue
from cellscribe.core.jobs.context import JobContext
from cellscribe.core.jobs.registry import JobKind
from cellscribe.integrations.mail.interface import MailRefusedError, MailSendError
from cellscribe.modules.agent import announce, audit, mailer, repository
from cellscribe.modules.agent import reply_claim as claim
from cellscribe.modules.agent import reply_repository as replies
from cellscribe.modules.agent.reply_subject import DECISION_KIND
from cellscribe.modules.intake import service as intake

SEND_KIND = "reply_send"
IDS = re.compile(r"<[^<>\s]+>")


class BadPayloadError(ValueError):
    pass


def _reply_id(payload: Mapping[str, object]) -> UUID:
    try:
        return UUID(str(payload.get("subject_id") or payload.get("reply_id")))
    except ValueError as error:
        raise BadPayloadError from error


async def _close(session: AsyncSession, reply: replies.ReplyRow, outcome: str, was: str) -> None:
    await replies.change_state(session, reply.id, was, "withdrawn")
    move = repository.Move("closed", outcome=outcome, finished=True)
    await repository.move(session, reply.run_id, move)
    detail: dict[str, object] = {"reply_id": str(reply.id), "outcome": outcome}
    await audit.record(session, reply.run_id, f"reply.{outcome}", f"agent.reply:{reply.id}", detail)
    await announce.reply_updated(session, reply.id)
    await announce.run_updated(session, reply.run_id)


async def _approve(session: AsyncSession, reply: replies.ReplyRow, content_hash: str) -> None:
    draft = await replies.latest_draft(session, reply.id)
    message = await intake.read_message(session, reply.message_id)
    target = f"agent.reply:{reply.id}"
    if draft is None or message is None or draft.content_hash != content_hash:
        await audit.record(session, reply.run_id, "reply.decision_refused", target, {"reason": "hash"})
        return
    if message.automatic:
        await _close(session, reply, "loop_guard", "waiting")
        return
    await replies.change_state(session, reply.id, "waiting", "sending")
    await repository.move(session, reply.run_id, repository.Move("sending"))
    await queue.enqueue(session, SEND_KIND, {"reply_id": str(reply.id)}, f"{SEND_KIND}:{reply.id}")
    detail: dict[str, object] = {
        "reply_id": str(reply.id),
        "content_hash": draft.content_hash,
        "version": draft.draft_version,
    }
    await audit.record(session, reply.run_id, "reply.approved", target, detail)
    await announce.reply_updated(session, reply.id)
    await announce.run_updated(session, reply.run_id)


async def reply_decision(context: JobContext) -> None:
    reply_id, outcome = _reply_id(context.payload), str(context.payload.get("outcome"))
    async with context.transaction() as session:
        reply = await replies.get_reply(session, reply_id, lock=True)
        if reply is None or reply.state != "waiting":
            return
        if outcome == "approved":
            await _approve(session, reply, str(context.payload.get("content_hash")))
        elif outcome == "rejected":
            await _close(session, reply, "reply_rejected", "waiting")
        elif outcome == "expired":
            await _close(session, reply, "approval_expired", "waiting")


async def _end(context: JobContext, reply: replies.ReplyRow, sent: str | None, code: str) -> None:
    async with context.transaction() as session:
        if sent is None:
            await replies.change_state(session, reply.id, "sending", "failed")
            move = repository.Move("failed", outcome=code, finished=True)
        else:
            await replies.change_state(session, reply.id, "sending", "sent")
            move = repository.Move("done", outcome="after_approval", finished=True)
        await repository.move(session, reply.run_id, move)
        action = "reply.sent" if sent else "reply.send_failed"
        detail: dict[str, object] = {"reply_id": str(reply.id), "code": code}
        draft = await replies.latest_draft(session, reply.id)
        if sent and draft is not None:
            detail = {**detail, "content_hash": draft.content_hash, "version": draft.draft_version}
        await audit.record(session, reply.run_id, action, f"agent.reply:{reply.id}", detail)
        await announce.reply_updated(session, reply.id)
        if sent:
            await announce.reply_sent(session, reply.id)
        await announce.run_updated(session, reply.run_id)


async def _start(
    context: JobContext,
) -> tuple[replies.ReplyRow, replies.DraftRow | None, intake.AgentMessage | None] | replies.ReplyRow | None:
    async with context.transaction() as session:
        reply = await replies.get_reply(session, _reply_id(context.payload), lock=True)
        if reply is None or reply.state != "sending":
            return None
        if not await claim.claim(session, reply):
            return reply
        draft = await replies.latest_draft(session, reply.id)
        return reply, draft, await intake.read_message(session, reply.message_id)


async def reply_send(context: JobContext) -> None:
    started = await _start(context)
    if started is None:
        return
    if isinstance(started, replies.ReplyRow):
        await _end(context, started, None, "interrupted")
        return
    reply, draft, message = started
    if draft is None or message is None:
        await _end(context, reply, None, "not_renderable")
        return
    ids = IDS.findall(message.internet_message_id)
    thread = mailer.Threaded(
        message.from_addr,
        draft.subject,
        draft.body,
        ids[0] if ids else "",
        " ".join(IDS.findall(message.references)),
    )
    try:
        sent = await mailer.send_threaded(mailer.settings_for(context), thread)
    except MailRefusedError:
        await _end(context, reply, None, "not_renderable")
        return
    except MailSendError as error:
        if not error.permanent:
            async with context.transaction() as session:
                await claim.give_back(session, reply, error.code)
            raise
        await _end(context, reply, None, error.code)
        return
    await _end(context, reply, sent, "sent")


KINDS: tuple[JobKind, ...] = (
    JobKind(DECISION_KIND, "workspace", reply_decision, "Apply a reply decision"),
    JobKind(SEND_KIND, "workspace", reply_send, "Send an approved reply"),
)


# The reply's jobs: apply an approval decision (send, withdraw or close) and send the approved text over SMTP.
