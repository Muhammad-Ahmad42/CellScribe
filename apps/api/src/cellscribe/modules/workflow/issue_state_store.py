from collections.abc import Sequence
from dataclasses import dataclass
from uuid import UUID

from sqlalchemy import bindparam, text
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.types import Uuid

from cellscribe.core.ids import uuid7

STATES = text(
    "SELECT issue_id, state, owner_id, dismissal_reason, version FROM workflow.issue_state "
    "WHERE workspace_id = core.current_workspace() AND issue_id = ANY(:ids)"
).bindparams(bindparam("ids", type_=ARRAY(Uuid())))
LOCKED = text(
    "SELECT issue_id, state, owner_id, dismissal_reason, version FROM workflow.issue_state "
    "WHERE workspace_id = core.current_workspace() AND issue_id = :id FOR UPDATE"
)
SAVE = text(
    "INSERT INTO workflow.issue_state (id, workspace_id, issue_id, state, owner_id, dismissal_reason, "
    "version, updated_at, updated_by) VALUES (:id, core.current_workspace(), :issue, :state, :owner, "
    ":reason, 2, now(), core.current_user_id()) ON CONFLICT (workspace_id, issue_id) DO UPDATE SET "
    "state = EXCLUDED.state, owner_id = EXCLUDED.owner_id, dismissal_reason = EXCLUDED.dismissal_reason, "
    "version = workflow.issue_state.version + 1, updated_at = now(), updated_by = EXCLUDED.updated_by "
    "WHERE workflow.issue_state.version = :seen RETURNING version"
)


@dataclass(frozen=True)
class IssueStateRow:
    issue_id: UUID
    state: str
    owner_id: UUID | None
    reason: str | None
    version: int


async def issue_states(session: AsyncSession, ids: Sequence[UUID]) -> dict[UUID, IssueStateRow]:
    rows = (await session.execute(STATES, {"ids": list(ids)})).all()
    return {
        r.issue_id: IssueStateRow(r.issue_id, r.state, r.owner_id, r.dismissal_reason, r.version)
        for r in rows
    }


async def lock_issue_state(session: AsyncSession, issue_id: UUID) -> IssueStateRow | None:
    r = (await session.execute(LOCKED, {"id": issue_id})).first()
    return (
        None if r is None else IssueStateRow(r.issue_id, r.state, r.owner_id, r.dismissal_reason, r.version)
    )


async def save_issue_state(session: AsyncSession, new: IssueStateRow, seen: int) -> int | None:
    values = {
        "id": uuid7(),
        "issue": new.issue_id,
        "state": new.state,
        "owner": new.owner_id,
        "reason": new.reason,
        "seen": seen,
    }
    found = await session.scalar(SAVE, values)
    return None if found is None else int(found)


# Workflow's reads, lock and write of workflow.issue_state, for the analysis triage.
