from dataclasses import replace
from datetime import UTC, datetime
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.jobs.context import JobContext
from cellscribe.core.jobs.registry import JobKind
from cellscribe.core.workspace_basics import workspace_basics
from cellscribe.integrations.mail.interface import MailRefusedError, MailSendError
from cellscribe.modules.agent import announce, audit, closing, mailer, repository, resume_repository
from cellscribe.modules.agent import reply_claim as claim
from cellscribe.modules.agent.question import Ask, sentence
from cellscribe.modules.agent.reply_mail import threaded
from cellscribe.modules.delivery.service import agent_mail
from cellscribe.modules.intake import service as intake

KIND = "question_send"
MARKS = (claim.QUESTION_STARTED, claim.QUESTION_RETURNED)
Started = tuple[UUID, mailer.Threaded | None] | UUID | None


class BadPayloadError(ValueError):
    pass


def _ask(context: JobContext) -> tuple[UUID, Ask]:
    try:
        payload = context.payload
        second = payload.get("second")
        return UUID(str(payload["run_id"])), Ask(
            str(payload["pattern"]), str(payload["leading"]), None if second is None else str(second)
        )
    except (KeyError, ValueError) as error:
        raise BadPayloadError from error


async def _compose(session: AsyncSession, run_id: UUID, ask: Ask) -> mailer.Threaded | None:
    run = await repository.get_run(session, run_id)
    message = None if run is None else await intake.read_message(session, run.message_id)
    if message is None:
        return None
    name = await agent_mail.workspace_name(session)
    basics = await workspace_basics(session)
    deadline = datetime.now(UTC) + resume_repository.EXPIRY_AFTER
    values = agent_mail.QuestionValues(
        message.subject, message.received_at, sentence(ask, name), deadline, name, basics.time_zone
    )
    shown = agent_mail.render_question(values)
    return replace(threaded(message, message.from_addr, shown.subject, shown.text), html=shown.html)


async def _start(context: JobContext) -> Started:
    run_id, ask = _ask(context)
    async with context.transaction() as session:
        run = await repository.get_run(session, run_id)
        if run is None or run.finished or run.state != "clarifying":
            return None
        if not await claim.claim_target(session, run_id, f"agent.question:{run_id}", MARKS):
            return run_id
        return run_id, await _compose(session, run_id, ask)


async def _end(
    context: JobContext, run_id: UUID, sent: bool, code: str, question_id: str | None = None
) -> None:
    async with context.transaction() as session:
        if sent:
            await resume_repository.mark_asked(session, run_id, question_id)
            await resume_repository.schedule_expiry(session, run_id)
            detail: dict[str, object] = {"code": code}
            await audit.record(session, run_id, "question.sent", f"agent.question:{run_id}", detail)
            await announce.run_updated(session, run_id)
            return
        await closing.end(session, run_id, "failed", code, "question.send_failed")


async def question_send(context: JobContext) -> None:
    started = await _start(context)
    if started is None:
        return
    if isinstance(started, UUID):
        await _end(context, started, False, "interrupted")
        return
    run_id, thread = started
    if thread is None:
        await _end(context, run_id, False, "not_renderable")
        return
    try:
        question_id = await mailer.send_threaded(mailer.settings_for(context), thread)
    except MailRefusedError:
        await _end(context, run_id, False, "not_renderable")
        return
    except MailSendError as error:
        if not error.permanent:
            async with context.transaction() as session:
                await claim.give_back_target(session, run_id, f"agent.question:{run_id}", error.code, MARKS)
            raise
        await _end(context, run_id, False, error.code)
        return
    await _end(context, run_id, True, "sent", question_id)


KINDS: tuple[JobKind, ...] = (JobKind(KIND, "workspace", question_send, "Send a clarifying question"),)


# The clarifying question's send job: M7 once per run through the send claim, then the 24-hour expiry.
