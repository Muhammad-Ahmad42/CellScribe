import json
from dataclasses import dataclass
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

FILE_STATE = text(
    "SELECT f.state, (SELECT l.state FROM intake.load l WHERE l.workspace_id = f.workspace_id "
    "AND l.file_id = f.id ORDER BY l.started_at DESC, l.id DESC LIMIT 1) AS last_load "
    "FROM intake.file f WHERE f.id = :id AND f.workspace_id = core.current_workspace() FOR UPDATE OF f"
)
INSERT_LOAD = text(
    "INSERT INTO intake.load (id, workspace_id, file_id, source_id) "
    "SELECT :load, workspace_id, id, source_id FROM intake.file "
    "WHERE id = :file AND workspace_id = core.current_workspace()"
)
AUDIT = text(
    "INSERT INTO audit.event (workspace_id, actor, action, target, detail) "
    "VALUES (core.current_workspace(), core.current_user_id()::text, 'file.reloaded', :target, "
    "CAST(:detail AS jsonb))"
)


@dataclass(frozen=True)
class FileState:
    state: str
    last_load: str | None


async def file_state(session: AsyncSession, file_id: UUID) -> FileState | None:
    row = (await session.execute(FILE_STATE, {"id": file_id})).first()
    return None if row is None else FileState(row.state, row.last_load)


async def insert_load(session: AsyncSession, load_id: UUID, file_id: UUID) -> None:
    await session.execute(INSERT_LOAD, {"load": load_id, "file": file_id})


async def audit_reload(session: AsyncSession, file_id: UUID, load_id: UUID) -> None:
    values = {"target": f"intake.file:{file_id}", "detail": json.dumps({"load_id": str(load_id)})}
    await session.execute(AUDIT, values)


# The queries behind loading a file again: the file under lock, the new load row and the audit event.
