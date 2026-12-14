from dataclasses import dataclass
from datetime import datetime
from typing import Literal, cast
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.ids import uuid7
from cellscribe.modules.ai.notes import store

Verdict = Literal["accepted", "rejected", "not_sure"]
INSERT = text(
    "INSERT INTO ai.label (id, workspace_id, issue_id, note_id, cause_code, verdict, right_cause_code, "
    "note, labelled_by, reason_code) VALUES (:id, core.current_workspace(), :issue, :note_id, :cause, "
    ":verdict, :right, :comment, :by, :reason)"
)
COMMENT_LIMIT = 500
LATEST = text(
    "SELECT DISTINCT ON (l.cause_code) l.cause_code, l.verdict, l.right_cause_code, l.labelled_by, "
    "l.created_at, m.display_name FROM ai.label l "
    "LEFT JOIN core.member_names() m ON m.user_id = l.labelled_by "
    "WHERE l.workspace_id = core.current_workspace() AND l.issue_id = :issue AND l.cause_code IS NOT NULL "
    "ORDER BY l.cause_code, l.created_at DESC, l.id DESC"
)


@dataclass(frozen=True)
class CauseLabelRow:
    verdict: Verdict
    right_cause_code: str | None
    by_name: str | None
    by_user: UUID
    at: datetime


async def latest_cause_labels(session: AsyncSession, issue_id: UUID) -> dict[str, CauseLabelRow]:
    rows = (await session.execute(LATEST, {"issue": issue_id})).all()
    return {
        row.cause_code: CauseLabelRow(
            cast(Verdict, row.verdict),
            row.right_cause_code,
            row.display_name,
            row.labelled_by,
            row.created_at,
        )
        for row in rows
    }


async def write_label(  # noqa: PLR0913, PLR0917
    session: AsyncSession,
    issue_id: UUID,
    cause_code: str | None,
    outcome: Verdict,
    reason_code: str | None,
    comment: str | None,
    by: UUID,
    *,
    note_id: UUID | None = None,
    right_cause_code: str | None = None,
) -> UUID:
    label_id = uuid7()
    values = {
        "id": label_id,
        "issue": issue_id,
        "note_id": note_id,
        "cause": cause_code,
        "verdict": outcome,
        "right": right_cause_code,
        "comment": None if comment is None else comment[:COMMENT_LIMIT],
        "by": by,
        "reason": reason_code,
    }
    await session.execute(INSERT, values)
    target = note_id if note_id is not None else issue_id
    await store.audit(session, "label.written", target, {"issue_id": issue_id, "verdict": outcome})
    return label_id


# Writes one label: a cause verdict on an issue, or a note rejection with its reason.
