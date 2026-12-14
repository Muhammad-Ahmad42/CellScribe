from collections.abc import Sequence
from dataclasses import dataclass
from datetime import date, datetime, time
from uuid import UUID

from sqlalchemy import bindparam, text
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.types import Date, DateTime

LOAD = text(
    "SELECT l.id, l.file_id, l.source_id, l.state, l.first_day, l.last_day, l.superseded_by, l.started_at, "
    "l.finished_at, l.rows_rejected, f.name AS file_name, f.received_at FROM intake.load l "
    "JOIN intake.file f ON f.workspace_id = l.workspace_id AND f.id = l.file_id "
    "WHERE l.id = :id AND l.workspace_id = core.current_workspace()"
)
FILES = text(
    "SELECT l.id AS load_id, l.file_id, f.name, s.kind, s.usual_arrival, f.received_at, l.state, "
    "l.rows_read, "
    "l.rows_rejected, l.slash_zero, l.nil, l.health_score, "
    "(SELECT js.step FROM core.job_status(ARRAY[f.job_id]) js LIMIT 1) AS step, "
    "n.finished_at AS replaced_at, nf.name AS replaced_by_name FROM intake.load l "
    "JOIN intake.file f ON f.workspace_id = l.workspace_id AND f.id = l.file_id "
    "JOIN intake.source s ON s.workspace_id = l.workspace_id AND s.id = l.source_id "
    "LEFT JOIN intake.load n ON n.workspace_id = l.workspace_id AND n.id = l.superseded_by "
    "LEFT JOIN intake.file nf ON nf.workspace_id = n.workspace_id AND nf.id = n.file_id "
    "WHERE l.workspace_id = core.current_workspace() AND (l.id = :asked OR (l.first_day <= :last "
    "AND l.last_day >= :first AND (l.state IN ('loaded', 'superseded') OR (l.state = 'failed' "
    "AND NOT EXISTS (SELECT 1 FROM intake.load x WHERE x.workspace_id = l.workspace_id "
    "AND x.file_id = l.file_id AND (x.started_at, x.id) > (l.started_at, l.id)))))) "
    "ORDER BY f.received_at, l.id"
)
DUPLICATES = text(
    "SELECT d.file_name, d.via, d.received_at, el.id AS load_id, "
    "COALESCE(el.finished_at, d.received_at) AS loaded_at "
    "FROM intake.duplicate d JOIN LATERAL (SELECT l.id, l.finished_at FROM intake.load l "
    "WHERE l.workspace_id = d.workspace_id AND l.file_id = d.duplicate_of "
    "ORDER BY l.started_at DESC, l.id DESC LIMIT 1) el ON true "
    "WHERE d.workspace_id = core.current_workspace() AND d.received_at >= :start AND d.received_at < :end "
    "ORDER BY d.received_at, d.id"
)
FIGURES = text(
    "SELECT count(*) AS cell_days, count(DISTINCT cell_id) AS cells, "
    "count(DISTINCT cell_id) FILTER (WHERE why && CAST(ARRAY[1] AS smallint[])) AS slash_zero, "
    "count(DISTINCT cell_id) FILTER (WHERE why && CAST(ARRAY[2] AS smallint[])) AS nil, "
    "count(*) FILTER (WHERE flags & 1 = 1) AS outage FROM kpi.cell_day "
    "WHERE workspace_id = core.current_workspace() AND period_start = ANY(:starts)"
).bindparams(bindparam("starts", type_=ARRAY(DateTime(timezone=True))))
CELLS_BY_DAY = text(
    "SELECT p.day, (SELECT count(*) FROM kpi.cell_day cd WHERE cd.workspace_id = core.current_workspace() "
    "AND cd.period_start = p.start) AS reported, "
    "CASE WHEN EXISTS (SELECT 1 FROM net.site WHERE workspace_id = core.current_workspace()) "
    "THEN (SELECT count(*) FROM net.cell c WHERE c.workspace_id = core.current_workspace() "
    "AND c.first_seen <= p.day AND c.last_seen >= p.day - 7) END AS expected "
    "FROM unnest(:days, :starts) AS p(day, start)"
).bindparams(
    bindparam("days", type_=ARRAY(Date())), bindparam("starts", type_=ARRAY(DateTime(timezone=True)))
)
REJECTS = text(
    "SELECT row_number, column_name, reason_code, detail FROM intake.reject "
    "WHERE workspace_id = core.current_workspace() AND load_id = :load AND row_number > :after "
    "ORDER BY row_number LIMIT :n"
)
SETTINGS = text(
    "SELECT COALESCE((SELECT b.data_health_threshold FROM core.current_workspace_basics() b), 80) "
    "AS threshold, COALESCE((SELECT b.stale_after_hours FROM core.current_workspace_basics() b), 26) "
    "AS stale_hours"
)
LAST_FILE = text(
    "SELECT max(received_at) FROM intake.file "
    "WHERE workspace_id = core.current_workspace() AND state = 'loaded'"
)


@dataclass(frozen=True)
class LoadRow:
    id: UUID
    file_id: UUID
    source_id: UUID
    state: str
    first_day: date | None
    last_day: date | None
    superseded_by: UUID | None
    started_at: datetime
    finished_at: datetime | None
    rows_rejected: int | None
    file_name: str
    received_at: datetime


@dataclass(frozen=True)
class FileData:
    load_id: UUID
    file_id: UUID
    name: str
    kind: str
    usual_arrival: time | None
    received_at: datetime
    state: str
    rows_read: int | None
    rows_rejected: int | None
    slash_zero: int
    nil: int
    health_score: int | None
    step: str | None
    replaced_at: datetime | None
    replaced_by_name: str | None


@dataclass(frozen=True)
class DuplicateData:
    file_name: str
    via: str
    received_at: datetime
    load_id: UUID
    loaded_at: datetime


@dataclass(frozen=True)
class FigureCounts:
    cell_days: int
    cells: int
    slash_zero: int
    nil: int
    outage: int


@dataclass(frozen=True)
class RejectData:
    row_number: int
    column_name: str | None
    reason_code: str
    detail: str | None


async def load_row(session: AsyncSession, load_id: UUID) -> LoadRow | None:
    row = (await session.execute(LOAD, {"id": load_id})).first()
    return None if row is None else LoadRow(**row._asdict())


async def files_for(session: AsyncSession, first: date, last: date, asked: UUID) -> list[FileData]:
    rows = (await session.execute(FILES, {"first": first, "last": last, "asked": asked})).all()
    return [FileData(**row._asdict()) for row in rows]


async def duplicates_between(session: AsyncSession, start: datetime, end: datetime) -> list[DuplicateData]:
    rows = (await session.execute(DUPLICATES, {"start": start, "end": end})).all()
    return [DuplicateData(**row._asdict()) for row in rows]


async def figure_counts(session: AsyncSession, starts: Sequence[datetime]) -> FigureCounts:
    row = (await session.execute(FIGURES, {"starts": list(starts)})).one()
    return FigureCounts(**{key: int(value) for key, value in row._asdict().items()})


async def cells_by_day(
    session: AsyncSession, stamps: dict[date, datetime]
) -> dict[date, tuple[int, int | None]]:
    values = {"days": list(stamps), "starts": list(stamps.values())}
    rows = (await session.execute(CELLS_BY_DAY, values)).all()
    return {row.day: (int(row.reported), None if row.expected is None else int(row.expected)) for row in rows}


async def rejects_page(session: AsyncSession, load_id: UUID, after: int, count: int) -> list[RejectData]:
    rows = (await session.execute(REJECTS, {"load": load_id, "after": after, "n": count})).all()
    return [RejectData(**row._asdict()) for row in rows]


async def settings(session: AsyncSession) -> tuple[int, float]:
    row = (await session.execute(SETTINGS)).one()
    return int(row.threshold), float(row.stale_hours)


async def last_file_at(session: AsyncSession) -> datetime | None:
    found = await session.scalar(LAST_FILE)
    return found if isinstance(found, datetime) else None


# The queries behind getLoad: the load, its files, duplicates, figures, cells per day, rejects and settings.
