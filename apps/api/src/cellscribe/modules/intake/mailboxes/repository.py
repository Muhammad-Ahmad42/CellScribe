from dataclasses import dataclass
from datetime import datetime
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.intake.sources.cursor import Position

MAILBOXES = text(
    "SELECT m.id, m.address, m.kind, m.state, m.state_since, m.created_at, "
    "(SELECT max(g.received_at) FROM intake.mail_message g "
    "WHERE g.workspace_id = core.current_workspace() AND g.mailbox_id = m.id) AS last_received_at "
    "FROM intake.mailbox m WHERE m.workspace_id = core.current_workspace() "
    "AND (CAST(:after_at AS timestamptz) IS NULL "
    "OR (m.created_at, m.id) > (CAST(:after_at AS timestamptz), CAST(:after_id AS uuid))) "
    "ORDER BY m.created_at, m.id LIMIT :limit"
)
INSERT_HOSTED = text(
    "INSERT INTO intake.mailbox (id, workspace_id, kind, address) "
    "VALUES (:id, core.current_workspace(), 'routing', :address) ON CONFLICT DO NOTHING RETURNING id"
)


@dataclass(frozen=True)
class MailboxRow:
    id: UUID
    address: str
    kind: str
    state: str
    state_since: datetime
    created_at: datetime
    last_received_at: datetime | None


async def list_mailboxes(session: AsyncSession, after: Position | None, limit: int) -> list[MailboxRow]:
    values = {
        "after_at": None if after is None else after.created_at,
        "after_id": None if after is None else after.id,
        "limit": limit,
    }
    rows = (await session.execute(MAILBOXES, values)).all()
    return [MailboxRow(**row._asdict()) for row in rows]


async def insert_hosted(session: AsyncSession, mailbox_id: UUID, address: str) -> bool:
    return await session.scalar(INSERT_HOSTED, {"id": mailbox_id, "address": address}) is not None


# The workspace's mailboxes with the arrival time of each one's newest message, in creation order.
