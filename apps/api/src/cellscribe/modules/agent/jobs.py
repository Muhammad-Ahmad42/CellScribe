from collections.abc import Mapping
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.jobs.context import JobContext
from cellscribe.core.jobs.registry import JobKind, JobSubject, PayloadIds
from cellscribe.modules.agent import answers, loop_guard, repository, settings
from cellscribe.modules.agent import drive as drive_module
from cellscribe.modules.agent.ports import Ports
from cellscribe.modules.agent.reply_jobs import KINDS as REPLY_KINDS
from cellscribe.modules.agent.reply_subject import register
from cellscribe.modules.agent.resume_jobs import KINDS as RESUME_KINDS
from cellscribe.modules.agent.types import RunRow, Settings

STEPS = {
    "classify": "Classify the email",
    "plan": "Plan the reads",
    "run_tools": "Read the data",
    "draft": "Write the draft",
    "release": "Ask for approval",
}


class BadPayloadError(ValueError):
    pass


def _id(context: JobContext, name: str) -> UUID | None:
    raw = context.payload.get(name)
    try:
        return None if raw is None else UUID(str(raw))
    except ValueError as error:
        raise BadPayloadError from error


async def _find_run(
    session: AsyncSession, ports: Ports, context: JobContext, found: Settings
) -> RunRow | None:
    run_id, message_id = _id(context, "run_id"), _id(context, "message_id")
    if run_id is not None:
        return await repository.get_run(session, run_id)
    if message_id is None:
        raise BadPayloadError
    existing = await repository.latest_run(session, message_id)
    if existing is not None:
        return existing
    inbound = await ports.inbox.read(session, message_id)
    if inbound is None or inbound.gate != "pass":
        return None
    parent = await answers.question_for(session, ports, inbound)
    started = await repository.start_run(
        session, repository.NewRun(message_id, inbound.thread_id, found.autonomy, parent=parent)
    )
    if parent is not None and not await answers.close_answered(session, parent, started.id):
        await repository.unlink_parent(session, started.id)
    return started


async def agent(context: JobContext) -> None:
    ports, _ = drive_module.services(context)
    async with context.transaction() as session:
        found = await settings.ensure_settings(session)
        run = await _find_run(session, ports, context, found)
        guarded = False
        if run is not None:
            await repository.set_job(session, run.id, context.id)
            fresh = not run.finished and run.state == "classifying"
            guarded = fresh and await loop_guard.close_if_automatic(session, ports, run)
    if run is None or guarded or run.finished or run.state == "waiting":
        return
    await drive_module.drive(context, run, found)


async def agent_subjects(session: AsyncSession, payloads: PayloadIds) -> Mapping[int, JobSubject]:
    runs = sorted({ids["run_id"] for ids in payloads.values() if "run_id" in ids})
    messages = await repository.messages_of(session, runs)
    found: dict[int, JobSubject] = {}
    for job, ids in payloads.items():
        message = ids.get("message_id") or messages.get(ids.get("run_id", UUID(int=0)))
        if message is not None:
            found[job] = JobSubject(None, None, "email", message)
    return found


KINDS: tuple[JobKind, ...] = (
    JobKind("agent", "workspace", agent, "Answer an email", steps=STEPS, subjects=agent_subjects),
    *REPLY_KINDS,
    *RESUME_KINDS,
)
register()


# The agent job: find or start the run, then take its graph to the next pause or end.
