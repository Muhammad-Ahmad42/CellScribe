from uuid import UUID

from cellscribe.core.jobs.context import JobContext
from cellscribe.core.jobs.registry import JobKind
from cellscribe.modules.agent import announce, audit, notify, repository, resume_repository, settings
from cellscribe.modules.agent.drive import drive, has_next

NO_ANSWER = "no_answer"
RESUMABLE = frozenset({"jobs", "care_agent"})


class BadPayloadError(ValueError):
    pass


def _run_id(context: JobContext) -> UUID:
    try:
        return UUID(str(context.payload["run_id"]))
    except (KeyError, ValueError) as error:
        raise BadPayloadError from error


async def agent_resume(context: JobContext) -> None:
    run_id = _run_id(context)
    async with context.transaction() as session:
        found = await settings.ensure_settings(session)
        waiting = await resume_repository.waiting_on(session, run_id)
        before = await repository.get_run(session, run_id)
        if waiting not in RESUMABLE or before is None:
            return
    if not await has_next(context, before, found):
        return
    async with context.transaction() as session:
        await repository.move(session, run_id, repository.Move("running_tools"))
        detail: dict[str, object] = {"was": waiting}
        await audit.record(session, run_id, "agent_run.resumed", f"agent.agent_run:{run_id}", detail)
        await announce.run_updated(session, run_id)
        run = await repository.get_run(session, run_id)
    if run is not None and not run.finished:
        await drive(context, run, found)


async def clarification_expiry(context: JobContext) -> None:
    run_id = _run_id(context)
    async with context.transaction() as session:
        if not await resume_repository.unanswered(session, run_id):
            return
        closed = repository.Move("closed", outcome=NO_ANSWER, finished=True)
        if not await repository.move(session, run_id, closed):
            return
        detail: dict[str, object] = {"code": NO_ANSWER}
        await audit.record(
            session, run_id, "agent_run.clarification_expired", f"agent.agent_run:{run_id}", detail
        )
        await announce.run_updated(session, run_id)
        asked = await repository.get_run(session, run_id)
        if asked is not None:
            await notify.hand_over(session, asked.message_id, asked.email_type)


KINDS: tuple[JobKind, ...] = (
    JobKind("agent_resume", "workspace", agent_resume, "Continue an email"),
    JobKind("clarification_expiry", "workspace", clarification_expiry, "Close an unanswered question"),
)


# The resume job (continue a waiting run from its checkpoint) and the expiry of an unanswered question.
