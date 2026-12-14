import json
from collections.abc import Mapping
from typing import Any
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.delivery.repository import FROM_REPORT, REPORT_COLUMNS

KIND = "compliance_pack"
LOCK = text(
    "SELECT id, status, title, period_start, period_end, scope, structure, content_hash, formats, pdf_theme, "
    "recipient_list_id FROM delivery.report WHERE workspace_id = core.current_workspace() AND id = :id "
    "AND kind = 'compliance_pack' FOR UPDATE"
)
SET_STATUS = text(
    "UPDATE delivery.report SET status = :status, scope = CAST(:scope AS jsonb), version = version + 1 "
    "WHERE workspace_id = core.current_workspace() AND id = :id"
)
SET_TITLE = text(
    "UPDATE delivery.report SET title = :title WHERE workspace_id = core.current_workspace() AND id = :id"
)
SAVE = text(
    "UPDATE delivery.report SET structure = CAST(:structure AS jsonb), content_hash = :hash, "
    "scope = CAST(:scope AS jsonb), version = version + 1 "
    "WHERE workspace_id = core.current_workspace() AND id = :id"
)
ORDER = "ORDER BY r.created_at DESC, r.id DESC"
PAGE = text(
    f"SELECT {REPORT_COLUMNS} {FROM_REPORT} AND r.kind = 'compliance_pack' "
    f"{ORDER} OFFSET :offset LIMIT :limit"
)
WAITING = text(
    f"SELECT r.id {FROM_REPORT} AND r.kind = 'compliance_pack' AND r.status = 'waiting_for_approval' "
    f"{ORDER} LIMIT 1"
)
NEWEST = text(f"SELECT r.id {FROM_REPORT} AND r.kind = 'compliance_pack' {ORDER} LIMIT 1")


async def lock(session: AsyncSession, pack_id: UUID) -> Mapping[str, Any] | None:
    row = (await session.execute(LOCK, {"id": pack_id})).mappings().first()
    return None if row is None else dict(row)


async def set_status(
    session: AsyncSession, pack_id: UUID, status: str, scope: Mapping[str, Any] | None = None
) -> None:
    values = {"id": pack_id, "status": status, "scope": json.dumps(dict(scope or {}))}
    await session.execute(SET_STATUS, values)


async def set_title(session: AsyncSession, pack_id: UUID, title: str) -> None:
    await session.execute(SET_TITLE, {"id": pack_id, "title": title})


async def save(
    session: AsyncSession, pack_id: UUID, structure: Mapping[str, Any], digest: str, scope: Mapping[str, Any]
) -> None:
    values = {
        "id": pack_id,
        "structure": json.dumps(structure),
        "hash": digest,
        "scope": json.dumps(dict(scope)),
    }
    await session.execute(SAVE, values)


async def page(session: AsyncSession, offset: int, limit: int) -> list[Mapping[str, Any]]:
    rows = (await session.execute(PAGE, {"offset": offset, "limit": limit})).mappings().all()
    return [dict(each) for each in rows]


async def default_id(session: AsyncSession) -> UUID | None:
    found = await session.scalar(WAITING)
    found = found if found is not None else await session.scalar(NEWEST)
    return None if found is None else UUID(str(found))


# The pack's database access: lock one, move its status, save its frozen structure, page and default.
