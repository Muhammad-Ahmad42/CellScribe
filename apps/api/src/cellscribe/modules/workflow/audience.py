from collections.abc import Sequence
from dataclasses import dataclass
from datetime import UTC, datetime
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.workflow import repository, subjects
from cellscribe.modules.workflow.reasons import RULES
from cellscribe.modules.workflow.rules import People, load_people
from cellscribe.modules.workflow.subjects import SubjectInfo

LIST_CHANGE = "recipient_list_change"


@dataclass(frozen=True)
class Waiting:
    approval_id: UUID
    subject_type: str
    subject_id: UUID
    requested_at: datetime
    expires_at: datetime | None
    info: SubjectInfo
    recipients: frozenset[UUID]
    reason: str


def reason_for(subject_type: str, people: People) -> str:
    if subject_type == LIST_CHANGE:
        return "workspace_admin"
    named = people.named.get(subject_type, frozenset()) & people.holders(RULES[subject_type].capability)
    return "named" if named else "role_default"


async def waiting_for(session: AsyncSession, approval_ids: Sequence[UUID]) -> list[Waiting]:
    people = await load_people(session)
    found: list[Waiting] = []
    for approval_id in approval_ids:
        row = await repository.get(session, approval_id)
        if row is None or row.status != "pending" or row.subject_type not in RULES:
            continue
        if row.expires_at is not None and row.expires_at <= datetime.now(UTC):
            continue
        port = subjects.port_of(row.subject_type)
        info = None if port is None else (await port.describe(session, [row.subject_id])).get(row.subject_id)
        if info is None or info.superseded:
            continue
        pool = people.pool(row.subject_type)
        if row.subject_type == LIST_CHANGE and row.requested_by is not None:
            pool = pool - {row.requested_by}
        reason = reason_for(row.subject_type, people)
        found.append(
            Waiting(
                row.id,
                row.subject_type,
                row.subject_id,
                row.requested_at,
                row.expires_at,
                info,
                pool,
                reason,
            )
        )
    return found


async def standing_of(session: AsyncSession, approval_id: UUID) -> tuple[str, str, SubjectInfo | None] | None:
    row = await repository.get(session, approval_id)
    if row is None:
        return None
    port = subjects.port_of(row.subject_type)
    info = None if port is None else (await port.describe(session, [row.subject_id])).get(row.subject_id)
    return row.status, row.subject_type, info


# Who may decide a waiting approval and what it shows, for delivery's M8 and O3 items.
