from dataclasses import dataclass
from datetime import date, datetime
from typing import Literal
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.events.outbox import OutboxEvent, append_event
from cellscribe.core.events.registry import EventType
from cellscribe.core.ids import uuid7
from cellscribe.modules.intake import load_repository as store
from cellscribe.modules.intake import repository
from cellscribe.modules.intake.load_repository import Outcome
from cellscribe.modules.intake.upload import repository as upload_repository

SETTLED_STATES = frozenset({"loaded", "failed", "infected"})
SettledState = Literal["loaded", "failed"]


@dataclass(frozen=True)
class LoadStart:
    file_id: UUID
    load_id: UUID
    source_id: UUID
    file_name: str
    media_type: str | None
    object_key: str | None
    replaces_load_id: UUID | None
    received_at: datetime


@dataclass(frozen=True)
class FileOutcome:
    state: SettledState
    code: str | None = None
    rows_rejected: int | None = None
    trace_id: str | None = None
    first_day: date | None = None
    last_day: date | None = None


@dataclass(frozen=True)
class Settled:
    load_id: UUID | None


async def _progress(session: AsyncSession, resource: str, resource_id: UUID) -> None:
    await append_event(session, OutboxEvent(EventType.JOB_PROGRESS, resource, str(resource_id)))


async def begin_load(session: AsyncSession, file_id: UUID, load_id: UUID | None) -> LoadStart | None:
    file = await store.lock_file(session, file_id)
    if file is None or file.state == "infected":
        return None
    if load_id is None and file.state in SETTLED_STATES:
        return None
    open_id = await store.open_load(session, file_id, load_id)
    if open_id is None and load_id is not None:
        return None
    if open_id is None:
        open_id = uuid7()
        await store.insert_load(session, open_id, file)
    if await store.set_loading(session, file_id):
        await _progress(session, "file", file_id)
    return LoadStart(
        file_id=file.id,
        load_id=open_id,
        source_id=file.source_id,
        file_name=file.name,
        media_type=file.media_type,
        object_key=file.object_key,
        replaces_load_id=file.replaces_load_id,
        received_at=file.received_at,
    )


async def must_wait(session: AsyncSession, file_id: UUID) -> bool:
    return await store.must_wait(session, file_id)


async def other_loads_checking(session: AsyncSession, load_id: UUID) -> bool:
    return await store.other_loads_checking(session, load_id)


async def settle_file(session: AsyncSession, file_id: UUID, result: FileOutcome) -> Settled | None:
    outcome = Outcome(
        result.state, result.code, result.trace_id, result.rows_rejected, result.first_day, result.last_day
    )
    if not await store.settle_file_row(session, file_id, outcome):
        return None
    await _progress(session, "file", file_id)
    load_id = await store.settle_open_load(session, file_id, outcome)
    if load_id is not None:
        await _progress(session, "load", load_id)
        if result.state == "failed":
            await append_event(session, OutboxEvent(EventType.LOAD_FAILED, "load", str(load_id)))
    return Settled(load_id)


async def audit_file_settled(session: AsyncSession, file_id: UUID, state: SettledState) -> None:
    row = await repository.file_by_id(session, file_id)
    detail: dict[str, str] = {}
    if row is not None:
        extras = {
            "code": row.failure_code,
            "trace_id": row.failure_trace,
            "load_id": None if row.load_id is None else str(row.load_id),
            "first_day": None if row.first_day is None else row.first_day.isoformat(),
            "last_day": None if row.last_day is None else row.last_day.isoformat(),
        }
        detail = {name: value for name, value in extras.items() if value is not None}
    await repository.audit(session, f"file.{state}", file_id, detail)


async def set_file_job(session: AsyncSession, file_id: UUID, job_id: int) -> None:
    await upload_repository.set_job(session, file_id, job_id)


# The load hand-over for normalisation: begin a load, the order rule, a file's job, and settling a file.
