from collections.abc import Sequence
from dataclasses import dataclass
from datetime import datetime
from uuid import UUID

from sqlalchemy import bindparam, text
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.types import Uuid

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.modules.workflow import repository
from cellscribe.modules.workflow.lists import enabled
from cellscribe.modules.workflow.reasons import RULES
from cellscribe.modules.workflow.repository import Window
from cellscribe.modules.workflow.rules import load_people

TRIAGE = text(
    "SELECT issue_id, state, owner_id, version, updated_at FROM workflow.issue_state "
    "WHERE workspace_id = core.current_workspace() AND issue_id = ANY(:ids)"
).bindparams(bindparam("ids", type_=ARRAY(Uuid())))
OPEN_STATES = frozenset({"new", "assigned", "watching"})


@dataclass(frozen=True)
class TriageRow:
    state: str
    owner_id: UUID | None
    version: int
    updated_at: datetime

    @property
    def is_open(self) -> bool:
        return self.state in OPEN_STATES

    @property
    def holder(self) -> UUID | None:
        return self.owner_id if self.state == "assigned" else None


@dataclass(frozen=True)
class PendingItem:
    subject_type: str
    requested_at: datetime
    approvers: frozenset[UUID]


@dataclass(frozen=True)
class Decided:
    decided_by: UUID
    minutes: int


async def triage_rows(session: AsyncSession, issue_ids: Sequence[UUID]) -> dict[UUID, TriageRow]:
    if not issue_ids:
        return {}
    rows = (await session.execute(TRIAGE, {"ids": list(issue_ids)})).all()
    return {r.issue_id: TriageRow(str(r.state), r.owner_id, int(r.version), r.updated_at) for r in rows}


async def pending_items(session: AsyncSession, context: WorkspaceContext) -> list[PendingItem]:
    people = await load_people(session)
    found = [
        each
        for each in await repository.pending(session, None)
        if each.subject_type in RULES and enabled(context, each.subject_type)
    ]
    return [
        PendingItem(each.subject_type, each.requested_at, people.pool(each.subject_type)) for each in found
    ]


async def decided_since(session: AsyncSession, since: datetime) -> list[Decided]:
    rows = await repository.decided(session, since, None, None, Window(5000))
    return [
        Decided(each.decided_by, int((each.decided_at - each.requested_at).total_seconds() // 60))
        for each in rows
        if each.status == "decided" and each.decided_by is not None and each.decided_at is not None
    ]


async def member_names(session: AsyncSession) -> dict[UUID, str]:
    return await repository.names(session)


# The manager pages' reads of workflow: issue triage rows, the pending approvals with their approvers.
