import json
from dataclasses import dataclass
from datetime import datetime
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

LOAD = text("SELECT true FROM intake.load WHERE workspace_id = core.current_workspace() AND id = :id")
DUPLICATE = text(
    "SELECT f.id, f.name, coalesce(l.finished_at, f.received_at) AS at, l.id AS load_id "
    "FROM intake.file f LEFT JOIN LATERAL (SELECT * FROM intake.load l "
    "WHERE l.workspace_id = f.workspace_id AND l.file_id = f.id "
    "ORDER BY l.started_at DESC, l.id DESC LIMIT 1) l ON true "
    "WHERE f.workspace_id = core.current_workspace() AND f.sha256 = :sha256"
)
INSERT = text(
    "INSERT INTO intake.file (id, workspace_id, source_id, name, media_type, size_bytes, sha256, object_key, "
    "uploaded_by, replaces_load_id) VALUES (:id, core.current_workspace(), :source_id, :name, :media_type, "
    ":size_bytes, :sha256, :object_key, core.current_user_id(), CAST(:replaces AS uuid)) "
    "ON CONFLICT ON CONSTRAINT file_once DO NOTHING RETURNING id"
)
SET_JOB = text(
    "UPDATE intake.file SET job_id = :job WHERE id = :id AND workspace_id = core.current_workspace()"
)
AUDIT = text(
    "INSERT INTO audit.event (workspace_id, actor, action, target, detail) "
    "VALUES (core.current_workspace(), core.current_user_id()::text, 'file.uploaded', :target, "
    "CAST(:detail AS jsonb))"
)


@dataclass(frozen=True)
class NewFile:
    id: UUID
    source_id: UUID
    name: str
    media_type: str
    size_bytes: int
    sha256: bytes
    object_key: str
    replaces: UUID | None


@dataclass(frozen=True)
class Earlier:
    file_id: UUID
    name: str
    loaded_at: datetime
    load_id: UUID | None


async def load_exists(session: AsyncSession, load_id: UUID) -> bool:
    return await session.scalar(LOAD, {"id": load_id}) is True


async def earlier_file(session: AsyncSession, sha256: bytes) -> Earlier | None:
    row = (await session.execute(DUPLICATE, {"sha256": sha256})).first()
    return None if row is None else Earlier(row.id, row.name, row.at, row.load_id)


async def insert_file(session: AsyncSession, new: NewFile) -> bool:
    values = {
        "id": new.id,
        "source_id": new.source_id,
        "name": new.name,
        "media_type": new.media_type,
        "size_bytes": new.size_bytes,
        "sha256": new.sha256,
        "object_key": new.object_key,
        "replaces": None if new.replaces is None else str(new.replaces),
    }
    return (await session.execute(INSERT, values)).first() is not None


async def set_job(session: AsyncSession, file_id: UUID, job_id: int) -> None:
    await session.execute(SET_JOB, {"id": file_id, "job": job_id})


async def audit_upload(session: AsyncSession, new: NewFile) -> None:
    detail = {"sha256": new.sha256.hex(), "size_bytes": new.size_bytes}
    if new.replaces is not None:
        detail["replaces_load_id"] = str(new.replaces)
    values = {"target": f"intake.file:{new.id}", "detail": json.dumps(detail)}
    await session.execute(AUDIT, values)


# The upload's queries: the replaced load, an earlier file with the same hash, the file row, its job, audit.
