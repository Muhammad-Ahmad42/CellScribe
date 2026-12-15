from datetime import datetime
from typing import Any
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

SHOWN = (
    "'report_sent', 'report_not_built', 'analysis_finished', 'alert', 'service_alert', 'audit_chain_broken', "
    "'approval_requested', 'hand_over', 'reply_send_failed', 'admin_assigned'"
)
BASE = (
    "FROM delivery.notification WHERE workspace_id = core.current_workspace() "
    f"AND user_id = core.current_user_id() AND kind IN ({SHOWN})"
)
PAGE = text(
    f"SELECT id, kind, resource_type, resource_id, created_at, read_at {BASE} "
    "AND (CAST(:after_at AS timestamptz) IS NULL OR (created_at, id) < (CAST(:after_at AS timestamptz), "
    "CAST(:after_id AS uuid))) ORDER BY created_at DESC, id DESC LIMIT :limit"
)
UNREAD = text(f"SELECT count(*) {BASE} AND read_at IS NULL")
EXISTS = text(f"SELECT 1 {BASE} AND id = :id")
MARK = text(
    "UPDATE delivery.notification SET read_at = now() WHERE workspace_id = core.current_workspace() "
    "AND user_id = core.current_user_id() AND id = :id AND read_at IS NULL"
)
MARK_ALL = text(
    "UPDATE delivery.notification SET read_at = now() WHERE workspace_id = core.current_workspace() "
    "AND user_id = core.current_user_id() AND read_at IS NULL AND created_at <= :up_to"
)


async def page(
    session: AsyncSession, after: tuple[datetime, UUID] | None, limit: int
) -> list[dict[str, Any]]:
    values = {
        "after_at": None if after is None else after[0],
        "after_id": None if after is None else after[1],
        "limit": limit,
    }
    return [dict(each) for each in (await session.execute(PAGE, values)).mappings().all()]


async def unread(session: AsyncSession) -> int:
    return int(await session.scalar(UNREAD) or 0)


async def owns(session: AsyncSession, notification_id: UUID) -> bool:
    return await session.scalar(EXISTS, {"id": notification_id}) is not None


async def mark(session: AsyncSession, notification_id: UUID) -> None:
    await session.execute(MARK, {"id": notification_id})


async def mark_all(session: AsyncSession, up_to: datetime) -> int:
    found = await session.execute(MARK_ALL, {"up_to": up_to})
    return int(getattr(found, "rowcount", 0))


# The caller's own notifications: a page, the unread count and marking one or all read.
