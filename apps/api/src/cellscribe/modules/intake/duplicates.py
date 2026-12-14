import json
from dataclasses import dataclass
from typing import Literal
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.ids import uuid7

INSERT = text(
    "INSERT INTO intake.duplicate (id, workspace_id, source_id, file_name, via, duplicate_of, request_key) "
    "VALUES (:id, core.current_workspace(), :source_id, :file_name, :via, :duplicate_of, :request_key) "
    "ON CONFLICT ON CONSTRAINT duplicate_once DO NOTHING RETURNING id"
)
AUDIT = text(
    "INSERT INTO audit.event (workspace_id, actor, action, target, detail) "
    "VALUES (core.current_workspace(), COALESCE(core.current_user_id()::text, 'system'), "
    "'file.duplicate_refused', :target, CAST(:detail AS jsonb))"
)


@dataclass(frozen=True)
class DuplicateRecord:
    source_id: UUID
    file_name: str
    via: Literal["upload", "mailbox"]
    duplicate_of: UUID
    request_key: str


async def record_duplicate(session: AsyncSession, record: DuplicateRecord) -> bool:
    values = {
        "id": uuid7(),
        "source_id": record.source_id,
        "file_name": record.file_name,
        "via": record.via,
        "duplicate_of": record.duplicate_of,
        "request_key": record.request_key,
    }
    if (await session.execute(INSERT, values)).first() is None:
        return False
    detail = {"via": record.via, "file_name": record.file_name}
    target = f"intake.file:{record.duplicate_of}"
    await session.execute(AUDIT, {"target": target, "detail": json.dumps(detail)})
    return True


# The refused-duplicate record: one row per earlier file and request key, written outside the refused request.
