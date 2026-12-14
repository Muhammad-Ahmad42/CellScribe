import json
from collections.abc import Sequence
from dataclasses import dataclass
from uuid import UUID

from sqlalchemy import bindparam, text
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.types import Uuid

from cellscribe.core.ids import uuid7
from cellscribe.modules.analysis.v1.triage_schemas import DismissReason, TriageState

STATES = text(
    "SELECT issue_id, state, owner_id, dismissal_reason, version FROM workflow.issue_state "
    "WHERE workspace_id = core.current_workspace() AND issue_id = ANY(:ids)"
).bindparams(bindparam("ids", type_=ARRAY(Uuid())))
LOCKED = text(
    "SELECT issue_id, state, owner_id, dismissal_reason, version FROM workflow.issue_state "
    "WHERE workspace_id = core.current_workspace() AND issue_id = :id FOR UPDATE"
)
INFO = text(
    "SELECT r.state AS run_state, r.superseded_by FROM analysis.issue i JOIN analysis.run r "
    "ON r.workspace_id = i.workspace_id AND r.id = i.run_id "
    "WHERE i.workspace_id = core.current_workspace() AND i.id = :id"
)
MEMBERS = text(
    "SELECT group_id, id FROM analysis.issue WHERE workspace_id = core.current_workspace() "
    "AND group_id = ANY(:ids) ORDER BY impact DESC, id"
).bindparams(bindparam("ids", type_=ARRAY(Uuid())))
GROUPS = text(
    "SELECT id FROM analysis.episode_group WHERE workspace_id = core.current_workspace() AND id = ANY(:ids)"
).bindparams(bindparam("ids", type_=ARRAY(Uuid())))
ROLES = text("SELECT user_id, role FROM core.membership WHERE ended_at IS NULL")
SAVE = text(
    "INSERT INTO workflow.issue_state (id, workspace_id, issue_id, state, owner_id, dismissal_reason, "
    "version, updated_at, updated_by) VALUES (:id, core.current_workspace(), :issue, :state, :owner, "
    ":reason, 2, now(), core.current_user_id()) ON CONFLICT (workspace_id, issue_id) DO UPDATE SET "
    "state = EXCLUDED.state, owner_id = EXCLUDED.owner_id, dismissal_reason = EXCLUDED.dismissal_reason, "
    "version = workflow.issue_state.version + 1, updated_at = now(), updated_by = EXCLUDED.updated_by "
    "WHERE workflow.issue_state.version = :seen RETURNING version"
)
AUDIT = text(
    "INSERT INTO audit.event (workspace_id, actor, action, target, detail) "
    "VALUES (core.current_workspace(), COALESCE(core.current_user_id()::text, 'system'), 'issue.triaged', "
    ":target, CAST(:detail AS jsonb))"
)


@dataclass(frozen=True)
class StateRow:
    state: TriageState
    owner_id: UUID | None
    reason: DismissReason | None
    version: int


NEW = StateRow("new", None, None, 1)


@dataclass(frozen=True)
class IssueInfo:
    superseded: bool


async def states_of(session: AsyncSession, ids: Sequence[UUID]) -> dict[UUID, StateRow]:
    rows = (await session.execute(STATES, {"ids": list(ids)})).all()
    return {r.issue_id: StateRow(r.state, r.owner_id, r.dismissal_reason, r.version) for r in rows}


async def locked_state(session: AsyncSession, issue_id: UUID) -> StateRow:
    row = (await session.execute(LOCKED, {"id": issue_id})).first()
    return NEW if row is None else StateRow(row.state, row.owner_id, row.dismissal_reason, row.version)


async def issue_info(session: AsyncSession, issue_id: UUID) -> IssueInfo | None:
    row = (await session.execute(INFO, {"id": issue_id})).first()
    return None if row is None else IssueInfo(row.run_state != "done" or row.superseded_by is not None)


async def members_of(session: AsyncSession, episode_ids: Sequence[UUID]) -> dict[UUID, list[UUID]]:
    found: dict[UUID, list[UUID]] = {}
    for row in (await session.execute(MEMBERS, {"ids": list(episode_ids)})).all():
        found.setdefault(row.group_id, []).append(row.id)
    return found


async def known_episodes(session: AsyncSession, episode_ids: Sequence[UUID]) -> set[UUID]:
    return set(await session.scalars(GROUPS, {"ids": list(episode_ids)}))


async def roles_of(session: AsyncSession) -> dict[UUID, str]:
    return {row.user_id: row.role for row in (await session.execute(ROLES)).all()}


async def save(session: AsyncSession, issue_id: UUID, new: StateRow, seen: int) -> int | None:
    values = {
        "id": uuid7(),
        "issue": issue_id,
        "state": new.state,
        "owner": new.owner_id,
        "reason": new.reason,
        "seen": seen,
    }
    found = await session.scalar(SAVE, values)
    return None if found is None else int(found)


async def audit(session: AsyncSession, issue_id: UUID, old: StateRow, new: StateRow) -> None:
    def shown(row: StateRow) -> dict[str, object]:
        return {"state": row.state, "assignee_id": str(row.owner_id or ""), "dismiss_reason": row.reason}

    detail = json.dumps({"old": shown(old), "new": shown(new)})
    await session.execute(AUDIT, {"target": f"analysis.issue:{issue_id}", "detail": detail})


# The queries behind the triage: each issue's state row, its lock and write, the people and the audit event.
