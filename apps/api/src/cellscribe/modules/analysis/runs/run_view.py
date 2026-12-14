from dataclasses import dataclass
from datetime import UTC, datetime
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.problems import NOT_FOUND, ProblemError
from cellscribe.modules.analysis.models import RunRow
from cellscribe.modules.analysis.runs import actions, run_parts, steps_view
from cellscribe.modules.analysis.runs import gather as read
from cellscribe.modules.analysis.runs.gather import Gathered
from cellscribe.modules.analysis.runs.item_view import partial_of
from cellscribe.modules.analysis.runs.marks import Marks, gather_marks
from cellscribe.modules.analysis.runs.run_schemas import Run
from cellscribe.modules.analysis.runs.schemas import ActionName, WithheldAction
from cellscribe.modules.analysis.store import runs as store
from cellscribe.modules.analysis.store import steps as step_store


def action_lists(
    row: RunRow, found: Gathered, context: WorkspaceContext
) -> tuple[list[ActionName], list[WithheldAction]]:
    state = read.state_of(row, found)
    unreadable = read.unreadable(row, found)
    wanted = actions.offered(row, state, row.id in found.dead, unreadable)
    return actions.split_actions(wanted, Capability.ANALYSES_RUN in context.capabilities)


@dataclass(frozen=True)
class Reading:
    found: Gathered
    marks: Marks
    context: WorkspaceContext
    trace_id: str


async def run_of(session: AsyncSession, row: RunRow, reading: Reading) -> Run:
    found, marks = reading.found, reading.marks
    shown = steps_view.shown_steps(await step_store.steps_of(session, row.id), found.dead.get(row.id))
    state = read.state_of(row, found)
    loads = found.loads.get(row.id, [])
    allowed, held = action_lists(row, found, reading.context)
    newer = row.superseded_by
    return Run(
        id=row.id,
        kind=row.kind,
        trigger=row.scope.trigger,
        day=row.day,
        state=state,
        scope=await run_parts.scope_full(session, row),
        started_at=row.started_at,
        finished_at=row.finished_at,
        file_count=len(loads),
        cell_count=row.cell_count,
        health_score=row.health_score,
        load_id=loads[0] if len(loads) == 1 else None,
        report_id=None,
        superseded_by=newer,
        superseded_by_started_at=None if newer is None else found.started.get(newer),
        failure=steps_view.failure_line(shown) if state == "failed" else None,
        steps=[steps_view.step_of(shown[key]) for key in shown],
        files=await run_parts.files_of(session, row, loads),
        summary=await run_parts.summary_of(session, reading.context, row, found, reading.trace_id),
        allowed_actions=allowed,
        withheld_actions=held,
        partial=partial_of(row, found, marks),
        stale=marks.stale,
        checked_at=datetime.now(UTC),
    )


async def read_run(session: AsyncSession, context: WorkspaceContext, run_id: UUID, trace_id: str) -> Run:
    row = await store.get_run(session, run_id)
    if row is None:
        raise ProblemError(NOT_FOUND)
    found = await read.gather(session, [row])
    marks = await gather_marks(session, [row.day], datetime.now(UTC))
    return await run_of(session, row, Reading(found, marks, context, trace_id))


# The full run of getRun and of the cancel and retry answers: steps, files, scope, summary, actions, marks.
