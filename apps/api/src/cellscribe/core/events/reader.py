from sqlalchemy import Row, text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.events.cursor import Cursor
from cellscribe.core.events.frames import OutboxRow

HORIZON = text("SELECT pg_snapshot_xmin(pg_current_snapshot())::text")
AFTER = text(
    "SELECT xact_id::text AS xact_id, id, user_id, type, resource_type, resource_id, version "
    "FROM core.event_outbox "
    "WHERE workspace_id = core.current_workspace() "
    "AND (xact_id, id) > (CAST(:xact AS text)::xid8, CAST(:id AS bigint)) "
    "AND xact_id < pg_snapshot_xmin(pg_current_snapshot()) "
    "ORDER BY xact_id, id LIMIT :limit"
)
REPLAYABLE = text(
    "SELECT EXISTS (SELECT 1 FROM core.event_outbox o WHERE o.workspace_id = core.current_workspace() "
    "AND o.xact_id = CAST(:xact AS text)::xid8 AND o.id = :id) "
    "AND NOT EXISTS (SELECT 1 FROM core.event_outbox o WHERE o.workspace_id = core.current_workspace() "
    "AND (o.xact_id, o.id) > (CAST(:xact AS text)::xid8, CAST(:id AS bigint)) "
    "AND o.created_at < now() - make_interval(secs => :window))"
)


def _row(found: Row[tuple[object, ...]]) -> OutboxRow:
    version = found.version
    return OutboxRow(
        cursor=Cursor(int(found.xact_id), int(found.id)),
        user_id=found.user_id,
        type=str(found.type),
        resource_type=str(found.resource_type),
        resource_id=str(found.resource_id),
        version=None if version is None else int(version),
    )


async def horizon(session: AsyncSession) -> Cursor:
    found = await session.scalar(HORIZON)
    return Cursor(int(str(found)), 0)


async def rows_after(session: AsyncSession, cursor: Cursor, limit: int) -> list[OutboxRow]:
    params = {"xact": str(cursor.xact_id), "id": cursor.id, "limit": limit}
    return [_row(found) for found in (await session.execute(AFTER, params)).all()]


async def replayable(session: AsyncSession, cursor: Cursor, window_seconds: int) -> bool:
    params = {"xact": str(cursor.xact_id), "id": cursor.id, "window": window_seconds}
    return bool(await session.scalar(REPLAYABLE, params))


# Outbox reads under one workspace: rows past a cursor and below the xmin horizon, in (xact_id, id) order.
