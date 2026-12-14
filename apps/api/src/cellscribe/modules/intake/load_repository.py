from dataclasses import dataclass
from datetime import date, datetime
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

LOCK_FILE = text(
    "SELECT id, source_id, name, media_type, object_key, replaces_load_id, received_at, state "
    "FROM intake.file WHERE id = :id AND workspace_id = core.current_workspace() FOR UPDATE"
)
OPEN_LOAD = text(
    "SELECT id FROM intake.load WHERE workspace_id = core.current_workspace() AND file_id = :file "
    "AND state = 'checking' AND (CAST(:load AS uuid) IS NULL OR id = CAST(:load AS uuid)) "
    "ORDER BY started_at DESC, id DESC LIMIT 1"
)
INSERT_LOAD = text(
    "INSERT INTO intake.load (id, workspace_id, file_id, source_id) "
    "VALUES (:id, core.current_workspace(), :file, :source)"
)
SET_LOADING = text(
    "UPDATE intake.file SET state = 'loading', failure_code = NULL, failure_trace = NULL "
    "WHERE id = :id AND workspace_id = core.current_workspace() "
    "AND state IN ('received', 'checking', 'failed') RETURNING id"
)
WAITING = text(
    "SELECT EXISTS (SELECT 1 FROM intake.file m JOIN intake.source s ON s.workspace_id = m.workspace_id "
    "AND s.id = m.source_id WHERE m.id = :id AND m.workspace_id = core.current_workspace() "
    "AND s.paused_at IS NOT NULL) OR EXISTS (SELECT 1 FROM intake.file m JOIN intake.file o "
    "ON o.workspace_id = m.workspace_id AND o.source_id = m.source_id AND o.id <> m.id "
    "WHERE m.id = :id AND m.workspace_id = core.current_workspace() "
    "AND o.state IN ('received', 'checking', 'loading') AND (o.received_at, o.id) < (m.received_at, m.id))"
)
CHECKING_ELSEWHERE = text(
    "SELECT EXISTS (SELECT 1 FROM intake.load o WHERE o.workspace_id = core.current_workspace() "
    "AND o.id <> :id AND o.state = 'checking')"
)
SETTLE_FILE = text(
    "UPDATE intake.file SET state = :state, failure_code = :code, failure_trace = :trace "
    "WHERE id = :id AND workspace_id = core.current_workspace() "
    "AND state IN ('received', 'checking', 'loading') RETURNING id"
)
SETTLE_LOAD = text(
    "UPDATE intake.load SET state = :state, failure_code = :code, finished_at = now(), "
    "rows_rejected = COALESCE(CAST(:rejected AS integer), rows_rejected), "
    "first_day = COALESCE(first_day, CAST(:first AS date)), "
    "last_day = COALESCE(last_day, CAST(:last AS date)) "
    "WHERE workspace_id = core.current_workspace() AND file_id = :file AND state = 'checking' RETURNING id"
)


@dataclass(frozen=True)
class LockedFile:
    id: UUID
    source_id: UUID
    name: str
    media_type: str | None
    object_key: str | None
    replaces_load_id: UUID | None
    received_at: datetime
    state: str


@dataclass(frozen=True)
class Outcome:
    state: str
    code: str | None
    trace: str | None
    rows_rejected: int | None
    first_day: date | None
    last_day: date | None


async def lock_file(session: AsyncSession, file_id: UUID) -> LockedFile | None:
    row = (await session.execute(LOCK_FILE, {"id": file_id})).first()
    return None if row is None else LockedFile(**row._asdict())


async def open_load(session: AsyncSession, file_id: UUID, load_id: UUID | None) -> UUID | None:
    found = await session.scalar(OPEN_LOAD, {"file": file_id, "load": load_id})
    return found if isinstance(found, UUID) else None


async def insert_load(session: AsyncSession, load_id: UUID, file: LockedFile) -> None:
    await session.execute(INSERT_LOAD, {"id": load_id, "file": file.id, "source": file.source_id})


async def set_loading(session: AsyncSession, file_id: UUID) -> bool:
    return (await session.execute(SET_LOADING, {"id": file_id})).first() is not None


async def must_wait(session: AsyncSession, file_id: UUID) -> bool:
    return await session.scalar(WAITING, {"id": file_id}) is True


async def other_loads_checking(session: AsyncSession, load_id: UUID) -> bool:
    return await session.scalar(CHECKING_ELSEWHERE, {"id": load_id}) is True


async def settle_file_row(session: AsyncSession, file_id: UUID, outcome: Outcome) -> bool:
    values = {"id": file_id, "state": outcome.state, "code": outcome.code, "trace": outcome.trace}
    return (await session.execute(SETTLE_FILE, values)).first() is not None


async def settle_open_load(session: AsyncSession, file_id: UUID, outcome: Outcome) -> UUID | None:
    values = {
        "file": file_id,
        "state": outcome.state,
        "code": outcome.code,
        "rejected": outcome.rows_rejected,
        "first": outcome.first_day,
        "last": outcome.last_day,
    }
    found = await session.scalar(SETTLE_LOAD, values)
    return found if isinstance(found, UUID) else None


# Intake's load queries: the file under lock, the open load, the load row, the wait rule and the settle.
