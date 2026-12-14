from collections.abc import Sequence
from dataclasses import dataclass
from typing import Literal, cast
from uuid import UUID

from sqlalchemy import bindparam, text
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.types import Uuid

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.modules.ai.notes.approvals import approvals_of, is_waiting_for_you
from cellscribe.modules.workflow.service import Approval

NoteState = Literal["waiting", "approved", "rejected", "expired", "none"]
NoneReason = Literal["not_enough_data", "minor"]
PARTS = text(
    "SELECT n.id, n.issue_id, n.state, n.none_reason, COALESCE(NOT lc.passed, false) AS held "
    "FROM ai.note n "
    "LEFT JOIN LATERAL (SELECT v.version, v.written_kind FROM ai.note_version v "
    "WHERE v.workspace_id = n.workspace_id AND v.note_id = n.id ORDER BY v.version DESC LIMIT 1) lv ON true "
    "LEFT JOIN LATERAL (SELECT c.matched, c.total, c.passed, c.mismatches FROM ai.number_check c "
    "WHERE c.workspace_id = n.workspace_id AND c.note_id = n.id AND c.version = lv.version "
    "ORDER BY c.attempt DESC LIMIT 1) lc ON true "
    "WHERE n.workspace_id = core.current_workspace() AND n.issue_id = ANY(:ids)"
).bindparams(bindparam("ids", type_=ARRAY(Uuid())))
COUNTS = text(
    "SELECT n.run_id, count(*) FILTER (WHERE n.state = 'waiting') AS waiting, "
    "count(*) FILTER (WHERE n.state = 'approved') AS approved, "
    "count(*) FILTER (WHERE n.state = 'rejected') AS rejected, "
    "COALESCE(sum(lc.matched), 0) AS matched, COALESCE(sum(lc.total), 0) AS total, "
    "COALESCE(sum(jsonb_array_length(lc.mismatches)) FILTER (WHERE NOT lc.passed), 0) AS held, "
    "count(*) FILTER (WHERE lv.written_kind = 'fallback') AS templates "
    "FROM ai.note n "
    "LEFT JOIN LATERAL (SELECT v.version, v.written_kind FROM ai.note_version v "
    "WHERE v.workspace_id = n.workspace_id AND v.note_id = n.id ORDER BY v.version DESC LIMIT 1) lv ON true "
    "LEFT JOIN LATERAL (SELECT c.matched, c.total, c.passed, c.mismatches FROM ai.number_check c "
    "WHERE c.workspace_id = n.workspace_id AND c.note_id = n.id AND c.version = lv.version "
    "ORDER BY c.attempt DESC LIMIT 1) lc ON true "
    "WHERE n.workspace_id = core.current_workspace() AND n.run_id = ANY(:runs) GROUP BY n.run_id"
).bindparams(bindparam("runs", type_=ARRAY(Uuid())))

HAS_NOTES = text(
    "SELECT EXISTS (SELECT 1 FROM ai.note WHERE workspace_id = core.current_workspace() AND run_id = :run)"
)


@dataclass(frozen=True)
class NotePart:
    note_id: UUID
    state: NoteState
    none_reason: NoneReason | None
    approver_name: str | None
    waiting_for_you: bool
    figure_held: bool


@dataclass(frozen=True)
class RunNoteCounts:
    waiting: int = 0
    approved: int = 0
    rejected: int = 0
    matched: int = 0
    total: int = 0
    held: int = 0
    templates: int = 0


def approver_of(approvals: dict[UUID, Approval], note_id: UUID) -> str | None:
    found = approvals.get(note_id)
    return found.approver_label if found is not None and found.status == "pending" else None


async def run_has_notes(session: AsyncSession, run_id: UUID) -> bool:
    return bool(await session.scalar(HAS_NOTES, {"run": run_id}))


async def note_parts(
    session: AsyncSession, issue_ids: Sequence[UUID], context: WorkspaceContext | None = None
) -> dict[UUID, NotePart]:
    if not issue_ids:
        return {}
    rows = (await session.execute(PARTS, {"ids": list(issue_ids)})).all()
    approvals = {} if context is None else await approvals_of(session, context, [row.id for row in rows])
    return {
        row.issue_id: NotePart(
            row.id,
            cast(NoteState, row.state),
            cast(NoneReason | None, row.none_reason),
            approver_of(approvals, row.id),
            row.id in approvals and is_waiting_for_you(approvals[row.id]),
            bool(row.held),
        )
        for row in rows
    }


async def run_note_counts(session: AsyncSession, run_ids: Sequence[UUID]) -> dict[UUID, RunNoteCounts]:
    found = {each: RunNoteCounts() for each in run_ids}
    if not run_ids:
        return found
    for row in (await session.execute(COUNTS, {"runs": list(run_ids)})).all():
        found[row.run_id] = RunNoteCounts(
            int(row.waiting),
            int(row.approved),
            int(row.rejected),
            int(row.matched),
            int(row.total),
            int(row.held),
            int(row.templates),
        )
    return found


# The note parts other modules compose: a note's state per issue, and a run's note and figure counts.
