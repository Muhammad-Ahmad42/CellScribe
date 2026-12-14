from collections.abc import Mapping
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.jobs.context import JobContext
from cellscribe.core.jobs.decisions import register_decision
from cellscribe.core.jobs.registry import JobKind, JobSubject, PayloadIds
from cellscribe.modules.ai.notes.decision import note_decision
from cellscribe.modules.ai.notes.job import run_notes

STEPS = {
    "write_notes": "Writing the notes",
    "check_numbers": "Checking the numbers",
    "waiting_for_budget": "Waiting for the AI budget",
}


class BadPayloadError(ValueError):
    pass


def _run_id(context: JobContext) -> UUID:
    try:
        return UUID(str(context.payload.get("run_id")))
    except ValueError as error:
        raise BadPayloadError from error


async def notes(context: JobContext) -> None:
    await run_notes(context, _run_id(context))


async def notes_subjects(session: AsyncSession, payloads: PayloadIds) -> Mapping[int, JobSubject]:
    return {
        job: JobSubject(None, None, "run", ids["run_id"]) for job, ids in payloads.items() if "run_id" in ids
    }


register_decision("note", "note_decision")
KINDS: tuple[JobKind, ...] = (
    JobKind(
        "notes",
        "workspace",
        notes,
        "Write the notes",
        timeout_seconds=3600,
        steps=STEPS,
        subjects=notes_subjects,
    ),
    JobKind("note_decision", "workspace", note_decision, "Apply a note decision"),
)


# The ai job kinds: notes (a run's notes) and note_decision (an approval's outcome applied to its note).
