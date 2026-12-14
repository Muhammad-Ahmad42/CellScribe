from dataclasses import dataclass
from datetime import date, datetime, time
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.zones import day_start, zone_on

LOADS = text(
    "SELECT l.id AS load_id, l.source_id, l.file_id, l.first_day, l.last_day, l.health_score, l.finished_at "
    "FROM intake.load l WHERE l.workspace_id = core.current_workspace() AND l.state = 'loaded' "
    "AND l.first_day <= :last AND l.last_day >= :first ORDER BY l.first_day, l.finished_at, l.id"
)
ORIGIN = text(
    "SELECT l.id AS load_id, f.id AS file_id, f.name AS file_name, s.id AS source_id, s.kind AS source_kind, "
    "s.name AS source_name, f.received_at, f.uploaded_by FROM intake.load l "
    "JOIN intake.file f ON f.workspace_id = l.workspace_id AND f.id = l.file_id "
    "JOIN intake.source s ON s.workspace_id = l.workspace_id AND s.id = l.source_id "
    "WHERE l.id = :id AND l.workspace_id = core.current_workspace()"
)
EXPECTATIONS = text(
    "SELECT s.id AS source_id, s.name, s.kind, s.usual_arrival, s.expected_daily, "
    "s.paused_at IS NOT NULL AS paused, "
    "(SELECT count(*) FROM intake.file f WHERE f.workspace_id = s.workspace_id AND f.source_id = s.id "
    "AND f.state <> 'infected' AND f.received_at >= :start AND f.received_at < :end) AS files_received, "
    "(SELECT count(*) FROM intake.file f WHERE f.workspace_id = s.workspace_id AND f.source_id = s.id "
    "AND f.state = 'loaded' AND f.received_at >= :start AND f.received_at < :end) AS files_loaded "
    "FROM intake.source s WHERE s.workspace_id = core.current_workspace() ORDER BY s.created_at, s.id"
)


@dataclass(frozen=True)
class LoadSpan:
    load_id: UUID
    source_id: UUID
    file_id: UUID
    first_day: date
    last_day: date
    health_score: int | None
    finished_at: datetime | None


@dataclass(frozen=True)
class LoadOrigin:
    load_id: UUID
    file_id: UUID
    file_name: str
    source_id: UUID
    source_kind: str
    source_name: str
    received_at: datetime
    uploaded_by: UUID | None


@dataclass(frozen=True)
class FileExpectation:
    source_id: UUID
    name: str
    kind: str
    usual_arrival: time | None
    expected_daily: int | None
    paused: bool
    files_received: int
    files_loaded: int


async def loads_for_days(session: AsyncSession, first: date, last: date) -> list[LoadSpan]:
    rows = (await session.execute(LOADS, {"first": first, "last": last})).all()
    return [LoadSpan(**row._asdict()) for row in rows]


async def load_origin(session: AsyncSession, load_id: UUID) -> LoadOrigin | None:
    row = (await session.execute(ORIGIN, {"id": load_id})).first()
    return None if row is None else LoadOrigin(**row._asdict())


async def file_expectations(session: AsyncSession, day: date) -> list[FileExpectation]:
    zone = await zone_on(session, day)
    values = {"start": day_start(day, zone), "end": day_start(date.fromordinal(day.toordinal() + 1), zone)}
    rows = (await session.execute(EXPECTATIONS, values)).all()
    return [FileExpectation(**row._asdict()) for row in rows]


# Read-only views of loads and files for the analysis batch: loads over days, a load's origin, a day's files.
