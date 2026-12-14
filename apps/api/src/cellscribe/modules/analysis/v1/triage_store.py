import json
from collections.abc import Sequence
from dataclasses import dataclass
from typing import cast
from uuid import UUID

from sqlalchemy import bindparam, text
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.types import Uuid

from cellscribe.modules.analysis.v1.triage_schemas import DismissReason, TriageState
from cellscribe.modules.workflow import service as wf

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


def as_state(row: wf.IssueStateRow) -> StateRow:
    state, reason = cast(TriageState, row.state), cast(DismissReason | None, row.reason)
    return StateRow(state, row.owner_id, reason, row.version)


async def states_of(session: AsyncSession, ids: Sequence[UUID]) -> dict[UUID, StateRow]:
    held = await wf.issue_states(session, ids)
    return {k: as_state(r) for k, r in held.items()}


async def locked_state(session: AsyncSession, issue_id: UUID) -> StateRow:
    row = await wf.lock_issue_state(session, issue_id)
    return NEW if row is None else as_state(row)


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
    row = wf.IssueStateRow(issue_id, new.state, new.owner_id, new.reason, new.version)
    return await wf.save_issue_state(session, row, seen)


async def audit(session: AsyncSession, issue_id: UUID, old: StateRow, new: StateRow) -> None:
    def shown(row: StateRow) -> dict[str, object]:
        return {"state": row.state, "assignee_id": str(row.owner_id or ""), "dismiss_reason": row.reason}

    detail = json.dumps({"old": shown(old), "new": shown(new)})
    await session.execute(AUDIT, {"target": f"analysis.issue:{issue_id}", "detail": detail})


# The queries behind the triage: each issue's state row, its lock and write, the people and the audit event.
