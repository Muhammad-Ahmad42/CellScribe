from dataclasses import dataclass
from datetime import datetime
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

HEAD = text(
    "SELECT s.id, s.visit_id, s.started_at, s.ended_at, s.plan_id, s.phase, s.upload_state, "
    "COALESCE(s.phone_model, d.model), COALESCE(s.os_version, d.os_version), "
    "COALESCE(s.app_version, d.app_version), s.nr_reporting, d.user_id "
    "FROM field.session s JOIN field.device d ON d.id = s.device_id "
    "WHERE s.workspace_id = core.current_workspace() AND s.id = :id"
)
COUNTS = text(
    "SELECT (SELECT count(*) FROM field.sample WHERE workspace_id = core.current_workspace() "
    "AND session_id = :id), (SELECT count(*) FROM field.test_result WHERE workspace_id = "
    "core.current_workspace() AND session_id = :id AND replaced_by IS NULL), "
    "GREATEST((SELECT max(taken_at) FROM field.sample WHERE workspace_id = core.current_workspace() "
    "AND session_id = :id), (SELECT max(started_at) FROM field.test_result WHERE workspace_id = "
    "core.current_workspace() AND session_id = :id))"
)
POINTS = text(
    "SELECT p.point_id, p.number, p.lat, p.lon, p.accuracy_m, p.taken_at FROM field.point p "
    "WHERE p.workspace_id = core.current_workspace() AND p.session_id = :id ORDER BY p.number, p.point_id"
)
SERVING = text(
    "SELECT DISTINCT ON (point_id) point_id, tech, pci, band, rsrp, rsrq, sinr FROM field.sample "
    "WHERE workspace_id = core.current_workspace() AND session_id = :id AND point_id IS NOT NULL "
    "ORDER BY point_id, taken_at DESC, id"
)
RESULTS = text(
    "SELECT id, point_id, kind, value, unit, jitter_ms, started_at, ended_at, lat, lon, state, stop_reason "
    "FROM field.test_result WHERE workspace_id = core.current_workspace() AND session_id = :id "
    "AND replaced_by IS NULL ORDER BY started_at, id"
)
SAMPLES = text(
    "SELECT id, taken_at, lat, lon, tech, pci, band, rsrp, rsrq, sinr FROM field.sample "
    "WHERE workspace_id = core.current_workspace() AND session_id = :id "
    "AND (CAST(:at AS timestamptz) IS NULL "
    "OR (taken_at, id) > (CAST(:at AS timestamptz), CAST(:after AS uuid))) "
    "ORDER BY taken_at, id LIMIT :limit"
)
TRACK = text(
    "SELECT lat, lon, taken_at FROM field.sample WHERE workspace_id = core.current_workspace() "
    "AND session_id = :id AND lat IS NOT NULL AND lon IS NOT NULL ORDER BY taken_at, id"
)
OTHER = text(
    "SELECT s.id, s.started_at, d.user_id FROM field.session s JOIN field.visit v "
    "ON v.workspace_id = s.workspace_id AND v.id = s.visit_id JOIN field.device d ON d.id = s.device_id "
    "WHERE s.workspace_id = core.current_workspace() AND v.change_id = :change AND s.phase = :phase "
    "AND s.id <> :id ORDER BY s.started_at DESC LIMIT 1"
)
MATCHES = text(
    "SELECT r.session_id, r.point_id, r.kind, r.value, r.unit, p.label FROM field.test_result r "
    "LEFT JOIN field.point p ON p.workspace_id = r.workspace_id AND p.point_id = r.point_id "
    "AND p.session_id = r.session_id WHERE r.workspace_id = core.current_workspace() "
    "AND r.session_id = ANY(CAST(:ids AS uuid[])) AND r.replaced_by IS NULL AND r.state = 'done' "
    "AND r.point_id IS NOT NULL ORDER BY r.started_at, r.id"
)


@dataclass(frozen=True)
class SessionHead:
    id: UUID
    visit_id: UUID | None
    started_at: datetime
    ended_at: datetime | None
    plan_id: UUID | None
    phase: str | None
    upload_state: str
    phone_model: str
    os_version: str
    app_version: str
    nr_reporting: str
    user_id: UUID


async def head(session: AsyncSession, session_id: UUID) -> SessionHead | None:
    row = (await session.execute(HEAD, {"id": session_id})).first()
    return None if row is None else SessionHead(*row)


async def counts(session: AsyncSession, session_id: UUID) -> tuple[int, int, datetime | None]:
    row = (await session.execute(COUNTS, {"id": session_id})).one()
    return int(row[0]), int(row[1]), row[2]


async def points(session: AsyncSession, session_id: UUID) -> list[tuple[object, ...]]:
    return [tuple(row) for row in await session.execute(POINTS, {"id": session_id})]


async def serving(session: AsyncSession, session_id: UUID) -> dict[UUID, tuple[object, ...]]:
    return {row[0]: tuple(row[1:]) for row in await session.execute(SERVING, {"id": session_id})}


async def results(session: AsyncSession, session_id: UUID) -> list[tuple[object, ...]]:
    return [tuple(row) for row in await session.execute(RESULTS, {"id": session_id})]


@dataclass(frozen=True)
class SampleRow:
    id: UUID
    taken_at: datetime
    lat: float | None
    lon: float | None
    tech: str | None
    pci: int | None
    band: str | None
    rsrp: float | None
    rsrq: float | None
    sinr: float | None

    @property
    def radio(self) -> tuple[object, ...]:
        return (self.tech, self.pci, self.band, self.rsrp, self.rsrq, self.sinr)


async def samples(
    session: AsyncSession, session_id: UUID, after: tuple[datetime, UUID] | None, limit: int
) -> list[SampleRow]:
    values = {"id": session_id, "at": None if after is None else after[0], "limit": limit}
    values["after"] = None if after is None else after[1]
    return [SampleRow(*row) for row in await session.execute(SAMPLES, values)]


async def track(session: AsyncSession, session_id: UUID) -> list[tuple[float, float, datetime]]:
    return [
        (float(row[0]), float(row[1]), row[2]) for row in await session.execute(TRACK, {"id": session_id})
    ]


async def other_session(
    session: AsyncSession, change_id: UUID, phase: str, session_id: UUID
) -> tuple[UUID, datetime, UUID] | None:
    row = (await session.execute(OTHER, {"change": change_id, "phase": phase, "id": session_id})).first()
    return None if row is None else (row[0], row[1], row[2])


async def matches(session: AsyncSession, ids: list[UUID]) -> list[tuple[object, ...]]:
    return [tuple(row) for row in await session.execute(MATCHES, {"ids": ids})]


# Session reads under the workspace: its head, counts, points, readings, results, samples and track.
