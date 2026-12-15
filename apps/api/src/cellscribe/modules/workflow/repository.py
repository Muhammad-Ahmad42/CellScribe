from dataclasses import dataclass
from datetime import datetime
from uuid import UUID

from sqlalchemy import RowMapping, text
from sqlalchemy.ext.asyncio import AsyncSession

GET = text("SELECT * FROM workflow.approval WHERE id = :id")
PENDING = text(
    "SELECT * FROM workflow.approval WHERE status = 'pending' "
    "AND (CAST(:type AS text) IS NULL OR subject_type = :type) "
    "AND (CAST(:owner AS uuid) IS NULL OR (subject_type = 'complaint_reply' AND requested_by = :owner)) "
    "ORDER BY requested_at, id LIMIT 1000"
)
DECIDED = text(
    "SELECT * FROM workflow.approval WHERE status <> 'pending' AND decided_at >= :since "
    "AND (CAST(:type AS text) IS NULL OR subject_type = :type) "
    "AND (CAST(:owner AS uuid) IS NULL OR (subject_type = 'complaint_reply' AND requested_by = :owner)) "
    "AND (CAST(:after_at AS timestamptz) IS NULL OR (decided_at, id) < (:after_at, CAST(:after_id AS uuid))) "
    "ORDER BY decided_at DESC, id DESC LIMIT :limit"
)
PENDING_OF = text(
    "SELECT * FROM workflow.approval WHERE status = 'pending' "
    "AND subject_type = :type AND subject_id = :subject FOR UPDATE"
)
INSERT = text(
    "INSERT INTO workflow.approval (id, workspace_id, subject_type, subject_id, content_hash, requested_by, "
    "expires_at, remind_at) VALUES "
    "(:id, core.current_workspace(), :type, :subject, :hash, :by, :expires, :remind)"
)
REHASH = text("UPDATE workflow.approval SET content_hash = :hash WHERE id = :id AND status = 'pending'")
DECIDE = text(
    "UPDATE workflow.approval SET status = 'decided', decision = :decision, decided_by = :by, "
    "decided_at = now(), reason_code = :reason, comment = :comment WHERE id = :id AND status = 'pending' "
    "AND content_hash = :body_hash AND (expires_at IS NULL OR expires_at > now()) RETURNING id"
)
LAPSED = text("SELECT expires_at IS NOT NULL AND expires_at <= now() FROM workflow.approval WHERE id = :id")
EXPIRE = text(
    "UPDATE workflow.approval SET status = 'expired', decided_at = now() WHERE id IN ("
    "SELECT id FROM workflow.approval WHERE status = 'pending' AND expires_at <= now() "
    "ORDER BY expires_at, id LIMIT 100 FOR UPDATE SKIP LOCKED) "
    "RETURNING id, subject_type, subject_id, content_hash"
)
REMIND = text(
    "UPDATE workflow.approval SET reminded_at = now() WHERE id IN ("
    "SELECT id FROM workflow.approval WHERE status = 'pending' AND reminded_at IS NULL "
    "AND remind_at <= now() "
    "ORDER BY remind_at, id LIMIT 100 FOR UPDATE SKIP LOCKED) RETURNING id"
)
ROLES = text("SELECT user_id, role FROM core.membership WHERE ended_at IS NULL")
NAMED = text(
    "SELECT a.subject_type, coalesce(a.user_id, m.user_id) AS user_id FROM workflow.approver_assignment a "
    "LEFT JOIN workflow.approver_group_member m ON m.group_id = a.group_id"
)
NAMES = text("SELECT user_id, display_name FROM core.member_names()")
LATEST = text(
    "SELECT * FROM workflow.approval WHERE subject_type = :type AND subject_id = :subject "
    "ORDER BY requested_at DESC, id DESC LIMIT 1"
)
COMMENT = text("SELECT comment FROM workflow.approval WHERE id = :id")


@dataclass(frozen=True)
class ApprovalRow:
    id: UUID
    subject_type: str
    subject_id: UUID
    status: str
    content_hash: str
    requested_by: UUID | None
    requested_at: datetime
    expires_at: datetime | None
    decided_by: UUID | None
    decision: str | None
    reason_code: str | None
    comment: str | None
    decided_at: datetime | None


@dataclass(frozen=True)
class Window:
    limit: int
    owner: UUID | None = None


def row_of(found: RowMapping) -> ApprovalRow:
    return ApprovalRow(**{name: found[name] for name in ApprovalRow.__dataclass_fields__})


async def get(session: AsyncSession, approval_id: UUID) -> ApprovalRow | None:
    found = (await session.execute(GET, {"id": approval_id})).mappings().first()
    return None if found is None else row_of(found)


async def pending(
    session: AsyncSession, subject_type: str | None, owner: UUID | None = None
) -> list[ApprovalRow]:
    rows = (await session.execute(PENDING, {"type": subject_type, "owner": owner})).mappings().all()
    return [row_of(each) for each in rows]


async def decided(
    session: AsyncSession,
    since: datetime,
    subject_type: str | None,
    after: tuple[datetime, UUID] | None,
    window: Window,
) -> list[ApprovalRow]:
    values = {
        "since": since,
        "type": subject_type,
        "owner": window.owner,
        "after_at": None if after is None else after[0],
        "after_id": None if after is None else str(after[1]),
        "limit": window.limit,
    }
    return [row_of(each) for each in (await session.execute(DECIDED, values)).mappings().all()]


async def pending_of(session: AsyncSession, subject_type: str, subject_id: UUID) -> ApprovalRow | None:
    found = (
        (await session.execute(PENDING_OF, {"type": subject_type, "subject": subject_id})).mappings().first()
    )
    return None if found is None else row_of(found)


async def latest_of(session: AsyncSession, subject_type: str, subject_id: UUID) -> ApprovalRow | None:
    found = (await session.execute(LATEST, {"type": subject_type, "subject": subject_id})).mappings().first()
    return None if found is None else row_of(found)


async def roles(session: AsyncSession) -> dict[UUID, str]:
    return {each.user_id: each.role for each in (await session.execute(ROLES)).all()}


async def named(session: AsyncSession) -> dict[str, frozenset[UUID]]:
    found: dict[str, set[UUID]] = {}
    for each in (await session.execute(NAMED)).all():
        if each.user_id is not None:
            found.setdefault(each.subject_type, set()).add(each.user_id)
    return {key: frozenset(value) for key, value in found.items()}


async def names(session: AsyncSession) -> dict[UUID, str]:
    return {each.user_id: each.display_name for each in (await session.execute(NAMES)).all()}


async def lapsed(session: AsyncSession, approval_id: UUID) -> bool:
    return bool(await session.scalar(LAPSED, {"id": approval_id}))


async def comment_of(session: AsyncSession, approval_id: UUID) -> str | None:
    found = await session.scalar(COMMENT, {"id": approval_id})
    return None if found is None else str(found)


# The approval table's queries: one row, the lists, the decision, the sweeps and who may decide.
