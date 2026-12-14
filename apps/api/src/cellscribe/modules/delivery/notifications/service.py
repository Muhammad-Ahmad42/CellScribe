from datetime import datetime
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.problems import NOT_FOUND, ProblemError
from cellscribe.modules.delivery.notifications import list_repository as repository
from cellscribe.modules.delivery.notifications.resolve import resolve
from cellscribe.modules.delivery.notifications.schemas import Count, Item, ItemPage
from cellscribe.modules.delivery.reports import cursor as cursors


async def read_page(
    session: AsyncSession, context: WorkspaceContext, after: str | None, limit: int
) -> ItemPage:
    rows = await repository.page(session, cursors.decode(after), limit + 1)
    shown: list[Item] = []
    for row in rows[:limit]:
        found = await resolve(session, row, context.workspace_id)
        if found is None:
            continue
        params, target, state = found
        shown.append(
            Item.model_validate(
                {
                    "id": row["id"],
                    "kind": row["kind"],
                    "created_at": row["created_at"],
                    "read_at": row["read_at"],
                    "target": target,
                    "subject_state": state,
                    "params": params,
                }
            )
        )
    last = rows[limit - 1] if len(rows) > limit else None
    more = None if last is None else cursors.encode(last["created_at"], last["id"])
    return ItemPage(data=shown, next_cursor=more)


async def unread_count(session: AsyncSession) -> Count:
    return Count(count=await repository.unread(session))


async def mark_read(session: AsyncSession, notification_id: UUID) -> None:
    if not await repository.owns(session, notification_id):
        raise ProblemError(NOT_FOUND)
    await repository.mark(session, notification_id)


async def mark_all_read(session: AsyncSession, up_to: datetime) -> Count:
    return Count(count=await repository.mark_all(session, up_to))


# The notifications list: the caller's own items resolved at read time, the unread count and marking read.
