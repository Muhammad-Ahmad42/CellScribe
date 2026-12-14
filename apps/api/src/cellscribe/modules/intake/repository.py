import json
from dataclasses import dataclass
from datetime import date, datetime
from uuid import UUID

from sqlalchemy import bindparam, text
from sqlalchemy.dialects.postgresql import ARRAY, JSONB
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.types import Uuid

FILE = text(
    "SELECT f.id, f.name, f.size_bytes, f.sha256, f.received_at, f.state, f.failure_code, f.failure_trace, "
    "f.replaces_load_id, f.job_id, f.object_key, l.id AS load_id, l.health_score, l.first_day, l.last_day, "
    "l.rows_rejected FROM intake.file f LEFT JOIN LATERAL (SELECT * FROM intake.load l "
    "WHERE l.workspace_id = f.workspace_id AND l.file_id = f.id "
    "ORDER BY l.started_at DESC, l.id DESC LIMIT 1) l ON true "
    "WHERE f.id = :id AND f.workspace_id = core.current_workspace()"
)
NAMES = text(
    "SELECT f.id, f.name, (SELECT l.id FROM intake.load l WHERE l.workspace_id = f.workspace_id "
    "AND l.file_id = f.id ORDER BY l.started_at DESC, l.id DESC LIMIT 1) AS load_id "
    "FROM intake.file f WHERE f.id = ANY(:ids) AND f.workspace_id = core.current_workspace()"
).bindparams(bindparam("ids", type_=ARRAY(Uuid())))
JOB_STEP = text("SELECT step FROM core.job_status(ARRAY[CAST(:id AS bigint)])")
CHECKING = text(
    "UPDATE intake.file SET state = 'checking' WHERE id = :id AND workspace_id = core.current_workspace() "
    "AND state IN ('received', 'checking')"
)
SETTLE = text(
    "UPDATE intake.file SET state = :state, failure_code = :code, failure_trace = :trace, "
    "object_key = CASE WHEN :drop_object THEN NULL ELSE object_key END "
    "WHERE id = :id AND workspace_id = core.current_workspace() "
    "AND state IN ('received', 'checking') RETURNING id"
)
HAND_OVER = text(
    "UPDATE intake.file SET job_id = :job, media_type = :media_type "
    "WHERE id = :id AND workspace_id = core.current_workspace() AND state = 'checking' RETURNING id"
)
AUDIT_COUNT = text(
    "SELECT count(*) FROM audit.event WHERE workspace_id = core.current_workspace() "
    "AND action = :action AND target = :target"
)
ENQUEUE = text("SELECT core.enqueue_job(:kind, :payload, :dedupe, NULL)").bindparams(
    bindparam("payload", type_=JSONB())
)
AUDIT = text(
    "INSERT INTO audit.event (workspace_id, actor, action, target, detail) "
    "VALUES (core.current_workspace(), 'system', :action, :target, CAST(:detail AS jsonb))"
)


@dataclass(frozen=True)
class FileRow:
    id: UUID
    name: str
    size_bytes: int
    sha256: bytes
    received_at: datetime
    state: str
    failure_code: str | None
    failure_trace: str | None
    replaces_load_id: UUID | None
    job_id: int | None
    object_key: str | None
    load_id: UUID | None
    health_score: int | None
    first_day: date | None
    last_day: date | None
    rows_rejected: int | None


async def file_by_id(session: AsyncSession, file_id: UUID) -> FileRow | None:
    row = (await session.execute(FILE, {"id": file_id})).first()
    return None if row is None else FileRow(**row._asdict())


async def file_names(session: AsyncSession, ids: list[UUID]) -> dict[UUID, tuple[str, UUID | None]]:
    rows = (await session.execute(NAMES, {"ids": ids})).all()
    return {row.id: (row.name, row.load_id) for row in rows}


async def job_step(session: AsyncSession, job_id: int) -> str | None:
    found = await session.scalar(JOB_STEP, {"id": job_id})
    return found if isinstance(found, str) else None


async def mark_checking(session: AsyncSession, file_id: UUID) -> None:
    await session.execute(CHECKING, {"id": file_id})


@dataclass(frozen=True)
class Settlement:
    state: str
    code: str
    trace: str

    @property
    def drops_object(self) -> bool:
        return self.state == "infected"


async def settle(session: AsyncSession, file_id: UUID, outcome: Settlement) -> bool:
    values = {
        "id": file_id,
        "state": outcome.state,
        "code": outcome.code,
        "trace": outcome.trace,
        "drop_object": outcome.drops_object,
    }
    return (await session.execute(SETTLE, values)).first() is not None


async def enqueue(session: AsyncSession, kind: str, payload: dict[str, str], dedupe: str) -> int:
    return int(await session.scalar(ENQUEUE, {"kind": kind, "payload": payload, "dedupe": dedupe}))


async def hand_over(session: AsyncSession, file_id: UUID, job_id: int, media_type: str) -> bool:
    values = {"id": file_id, "job": job_id, "media_type": media_type}
    return (await session.execute(HAND_OVER, values)).first() is not None


async def audit_target(session: AsyncSession, action: str, target: str, detail: dict[str, str]) -> None:
    await session.execute(AUDIT, {"action": action, "target": target, "detail": json.dumps(detail)})


async def audit(session: AsyncSession, action: str, file_id: UUID, detail: dict[str, str]) -> None:
    await audit_target(session, action, f"intake.file:{file_id}", detail)


async def audit_count(session: AsyncSession, action: str, file_id: UUID) -> int:
    values = {"action": action, "target": f"intake.file:{file_id}"}
    return int(await session.scalar(AUDIT_COUNT, values) or 0)


# Intake's file reads and writes: the status, names for the job list, the state, audit and hand-over.
