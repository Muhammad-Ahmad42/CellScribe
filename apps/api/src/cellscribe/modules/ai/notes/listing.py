import base64
import binascii
import json
from collections.abc import Sequence
from datetime import UTC, datetime
from typing import Any
from uuid import UUID

from sqlalchemy import Row, text

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.problems import NOT_FOUND, VALIDATION, FieldError, ProblemError
from cellscribe.modules.ai.notes.approvals import approvals_of, is_waiting_for_you
from cellscribe.modules.ai.schemas import NoteListItem, NotePage, NoteSummary
from cellscribe.modules.analysis import service as analysis
from cellscribe.modules.workflow.service import Approval

LIST = text(
    "SELECT n.id, n.issue_id, n.created_at, lc.matched, lc.total, lc.passed, lc.mismatches "
    "FROM ai.note n LEFT JOIN LATERAL (SELECT c.matched, c.total, c.passed, c.mismatches "
    "FROM ai.number_check c "
    "WHERE c.workspace_id = n.workspace_id AND c.note_id = n.id AND c.version = (SELECT max(v.version) "
    "FROM ai.note_version v WHERE v.workspace_id = n.workspace_id AND v.note_id = n.id) "
    "ORDER BY c.attempt DESC LIMIT 1) lc ON true "
    "WHERE n.workspace_id = core.current_workspace() AND n.run_id = :run "
    "AND (CAST(:state AS text) IS NULL OR n.state = :state) "
    "AND (CAST(:at AS timestamptz) IS NULL OR (n.created_at, n.id) > (:at, CAST(:after AS uuid))) "
    "ORDER BY n.created_at, n.id LIMIT :lim"
)


def encode(at: datetime, note_id: UUID) -> str:
    raw = json.dumps({"at": at.isoformat(), "id": str(note_id)}, separators=(",", ":")).encode()
    return base64.urlsafe_b64encode(raw).decode().rstrip("=")


def decode(cursor: str | None) -> tuple[datetime | None, str | None]:
    if cursor is None:
        return None, None
    try:
        found = json.loads(base64.urlsafe_b64decode(cursor + "=" * (-len(cursor) % 4)))
        return datetime.fromisoformat(found["at"]), str(UUID(found["id"]))
    except (binascii.Error, ValueError, KeyError, TypeError) as error:
        raise ProblemError(
            VALIDATION, errors=[FieldError(pointer="/cursor", detail="is not valid")]
        ) from error


def summary(row: Row[Any]) -> NoteSummary:
    held = 0 if row.passed is None or row.passed else len(row.mismatches)
    return NoteSummary(matched=row.matched or 0, total=row.total or 0, held_back=held)


async def list_notes(
    context: WorkspaceContext, run_id: UUID, state: str | None, cursor: str | None, limit: int
) -> NotePage:
    at, after = decode(cursor)
    async with context.transaction() as session:
        if not await analysis.run_exists(session, run_id):
            raise ProblemError(NOT_FOUND)
        values = {"run": run_id, "state": state, "at": at, "after": after, "lim": limit + 1}
        rows = (await session.execute(LIST, values)).all()
        lines = await analysis.issue_lines(session, [row.issue_id for row in rows[:limit]])
        approvals = await approvals_of(session, context, [row.id for row in rows[:limit]])
        return page_of(rows, lines, approvals, limit)


def page_of(
    rows: Sequence[Row[Any]],
    lines: dict[UUID, analysis.IssueLine],
    approvals: dict[UUID, Approval],
    limit: int,
) -> NotePage:
    shown = rows[:limit]
    data = [
        NoteListItem(
            id=row.id,
            issue_id=row.issue_id,
            cell_name=lines[row.issue_id].cell_name if row.issue_id in lines else "Unknown",
            kpi_short_name=lines[row.issue_id].kpi_name if row.issue_id in lines else "Unknown",
            number_check=summary(row),
            approver_name=approvals[row.id].approver_label if row.id in approvals else None,
            waiting_for_you=row.id in approvals and is_waiting_for_you(approvals[row.id]),
            requested_at=approvals[row.id].requested_at if row.id in approvals else None,
        )
        for row in shown
    ]
    more = encode(shown[-1].created_at, shown[-1].id) if len(rows) > limit and shown else None
    return NotePage(checked_at=datetime.now(UTC), data=data, next_cursor=more)


# listNotes: a run's notes by state, oldest first, with a keyset cursor and the number check in short.
