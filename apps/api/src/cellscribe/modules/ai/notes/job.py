import logging
from dataclasses import replace
from datetime import UTC, datetime
from typing import Final
from uuid import UUID

from cellscribe.core.jobs.context import JobContext, JobDeferredError, JobLockLostError
from cellscribe.modules.ai.calls.runtime import MODEL_SERVICE, LazyRuntime, ModelRuntime
from cellscribe.modules.ai.calls.types import BudgetHeldError, BudgetStoppedError
from cellscribe.modules.ai.facts.service import issue_packet, store_packet
from cellscribe.modules.ai.notes import parts, store, versions
from cellscribe.modules.ai.notes.drafting import draft_note
from cellscribe.modules.ai.notes.names import fill, fill_segments, issue_names
from cellscribe.modules.analysis import service as analysis

logger = logging.getLogger("cellscribe.ai")
WRITE: Final = "write_notes"
CHECK: Final = "check_numbers"
WAITING = "waiting_for_budget"


def runtime_of(context: JobContext) -> ModelRuntime | None:
    lazy = context.services.get(MODEL_SERVICE)
    if not isinstance(lazy, LazyRuntime):
        return None
    try:
        return lazy.get()
    except Exception:
        logger.warning("the model runtime is not available; notes use the template")
        return None


async def write_one(context: JobContext, run_id: UUID, issue: analysis.NoteIssue) -> None:
    if issue.not_enough_data or issue.severity == "minor":
        reason = "not_enough_data" if issue.not_enough_data else "minor"
        async with context.transaction() as session:
            await versions.write_none(session, issue.id, run_id, reason)
        return
    async with context.transaction() as session:
        packet = await issue_packet(session, issue.id)
        stored = await store_packet(session, "issue", issue.id, packet)
        names = await issue_names(session, issue.id)
    sealed = packet.model_copy(update={"hash": stored.hash})
    drafted = await draft_note(
        context.sessions, runtime_of(context), require_workspace(context), sealed, stored.id
    )
    if drafted.kind == "model":
        drafted = replace(
            drafted, text=fill(drafted.text, names), segments=fill_segments(drafted.segments, names)
        )
    async with context.transaction() as session:
        await versions.write_note(session, issue.id, run_id, stored.id, drafted)


async def write_all(context: JobContext, run_id: UUID) -> bool:
    async with context.transaction() as session:
        issues = await analysis.run_issues(session, run_id)
        have = await store.notes_of_issues(session, [each.id for each in issues])
    for issue in issues:
        if issue.id in have:
            continue
        async with context.transaction() as session:
            if not await analysis.begin_notes(session, run_id):
                return False
        await write_one(context, run_id, issue)
    return True


def require_workspace(context: JobContext) -> UUID:
    if context.workspace_id is None:
        raise ValueError("the notes job runs inside a workspace")
    return context.workspace_id


def wait_seconds(resets_at: datetime) -> int:
    return max(1, int((resets_at - datetime.now(UTC)).total_seconds()))


async def conclude(context: JobContext, run_id: UUID) -> None:
    async with context.transaction() as session:
        counts = (await parts.run_note_counts(session, [run_id]))[run_id]
        issues = await analysis.run_issues(session, run_id)
        written = len(await store.notes_of_issues(session, [each.id for each in issues]))
        await analysis.finish_note_step(
            session, run_id, WRITE, {"value": written, "of": len(issues), "unit": "issues"}
        )
        await analysis.start_note_step(session, run_id, CHECK)
        warnings = []
        if counts.templates:
            text = f"{counts.templates} notes use the fixed template and the facts table."
            warnings.append({"code": "template_notes", "count": counts.templates, "text": text})
        if counts.held:
            warnings.append(
                {
                    "code": "figures_held_back",
                    "count": counts.held,
                    "text": f"{counts.held} figures held back.",
                }
            )
        figure = {"value": counts.matched, "of": counts.total, "unit": "figures"}
        await analysis.finish_note_step(session, run_id, CHECK, figure, warnings)
        await analysis.finish_run(session, run_id)


async def run_notes(context: JobContext, run_id: UUID) -> None:
    async with context.transaction() as session:
        if not await analysis.begin_notes(session, run_id):
            return
        await analysis.start_note_step(session, run_id, WRITE)
    await context.set_step(WRITE)
    try:
        if await write_all(context, run_id):
            await conclude(context, run_id)
    except (BudgetHeldError, BudgetStoppedError) as held:
        await context.set_step(WAITING)
        raise JobDeferredError(wait_seconds(held.resets_at)) from held
    except (JobDeferredError, JobLockLostError):
        raise
    except Exception:
        async with context.transaction() as session:
            await analysis.fail_notes(session, run_id, context.id, WRITE)
        raise


# The notes job: a note for each critical or major issue, then the run's last steps and its finish.
