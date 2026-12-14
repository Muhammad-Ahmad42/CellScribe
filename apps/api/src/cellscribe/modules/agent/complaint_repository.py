from dataclasses import dataclass
from datetime import datetime
from uuid import UUID

from sqlalchemy import TextClause, text
from sqlalchemy.ext.asyncio import AsyncSession

COLUMNS = (
    "r.id, r.message_id, r.state, r.waiting_on, r.outcome_code, r.assignee_id, r.classification, "
    "v.received_at, v.from_name, v.from_addr, v.subject, v.attachment_count, "
    "p.id AS reply_id, p.state AS reply_state"
)
SOURCE = (
    "FROM agent.agent_run r JOIN intake.email_view v "
    "ON v.id = r.message_id AND v.workspace_id = r.workspace_id "
    "LEFT JOIN agent.reply p ON p.run_id = r.id AND p.kind = 'complaint_reply' "
    "AND p.workspace_id = r.workspace_id "
    "WHERE r.workspace_id = core.current_workspace() AND r.email_type = 'complaint' "
    "AND NOT EXISTS (SELECT 1 FROM agent.agent_run x WHERE x.message_id = r.message_id "
    "AND x.workspace_id = r.workspace_id AND x.attempt > r.attempt) "
    "AND (CAST(:user AS uuid) IS NULL OR r.assignee_id = :user) "
)
LIST = text(
    f"SELECT {COLUMNS} {SOURCE} "
    "AND (CAST(:at AS timestamptz) IS NULL OR (v.received_at, r.id) < (:at, :last)) "
    "ORDER BY v.received_at DESC, r.id DESC LIMIT :size"
)
COUNT = text(f"SELECT count(*) {SOURCE}")
ONE = text(f"SELECT {COLUMNS} {SOURCE} AND r.id = :id")


@dataclass(frozen=True)
class ComplaintRow:
    id: UUID
    message_id: UUID
    state: str
    waiting_on: str | None
    outcome_code: str | None
    assignee_id: UUID | None
    classification: dict[str, object] | None
    received_at: datetime
    from_name: str | None
    from_addr: str
    subject: str | None
    attachment_count: int
    reply_id: UUID | None
    reply_state: str | None


async def _rows(session: AsyncSession, query: TextClause, values: dict[str, object]) -> list[ComplaintRow]:
    return [ComplaintRow(**dict(each)) for each in (await session.execute(query, values)).mappings().all()]


async def list_page(
    session: AsyncSession, user: UUID | None, after: tuple[datetime, UUID] | None, size: int
) -> list[ComplaintRow]:
    values: dict[str, object] = {
        "user": user,
        "at": None if after is None else after[0],
        "last": None if after is None else after[1],
        "size": size,
    }
    return await _rows(session, LIST, values)


async def total(session: AsyncSession, user: UUID | None) -> int:
    return int(await session.scalar(COUNT, {"user": user}) or 0)


async def one(session: AsyncSession, user: UUID | None, run_id: UUID) -> ComplaintRow | None:
    found = await _rows(session, ONE, {"user": user, "id": run_id})
    return found[0] if found else None


# SQL of the complaint reads: runs of the complaint type with their message and reply, assigned or all.
