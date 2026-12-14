from typing import cast

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.ids import uuid7
from cellscribe.modules.intake.mailboxes import repository
from cellscribe.modules.intake.mailboxes.repository import MailboxRow
from cellscribe.modules.intake.mailboxes.schemas import Mailbox, MailboxKind, MailboxPage, MailboxState
from cellscribe.modules.intake.sources.cursor import Position, decode_position, encode_position


def mailbox_view(row: MailboxRow) -> Mailbox:
    return Mailbox(
        id=row.id,
        address=row.address,
        kind=cast(MailboxKind, row.kind),
        state=cast(MailboxState, row.state),
        state_since=row.state_since,
        last_received_at=row.last_received_at,
    )


async def list_mailboxes(context: WorkspaceContext, cursor: str | None, limit: int) -> MailboxPage:
    after = decode_position(cursor)
    async with context.transaction() as session:
        rows = await repository.list_mailboxes(session, after, limit + 1)
    shown = rows[:limit]
    more = len(rows) > limit
    last = shown[-1] if more else None
    next_cursor = None if last is None else encode_position(Position(0, last.created_at, last.id))
    return MailboxPage(data=[mailbox_view(row) for row in shown], next_cursor=next_cursor)


async def create_hosted_mailbox(session: AsyncSession, address: str) -> bool:
    return await repository.insert_hosted(session, uuid7(), address.lower())


# The mailbox list for F1 and J7, the mailbox view for sources, and a new workspace's hosted mailbox.
