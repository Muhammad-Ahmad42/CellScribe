import json
from collections.abc import Mapping, Sequence
from dataclasses import dataclass
from datetime import datetime
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

COLUMNS = (
    "v.id, v.assignee_id, v.kind, v.reason, v.cell_ids, v.due_at, v.completed_at, v.test_plan_id, "
    "p.name, v.tests, v.where_kind, v.route, v.version, v.site_id, v.change_id"
)
FROM = (
    "FROM field.visit v JOIN field.test_plan p ON p.workspace_id = v.workspace_id AND p.id = v.test_plan_id "
    "WHERE v.workspace_id = core.current_workspace() AND v.due_at IS NOT NULL"
)
DAY = text(
    f"SELECT {COLUMNS} {FROM} AND v.due_at >= :start AND v.due_at < :end "
    "AND (CAST(:me AS uuid) IS NULL OR v.assignee_id = :me)"
)
ONE = text(f"SELECT {COLUMNS} {FROM} AND v.id = :id AND (CAST(:me AS uuid) IS NULL OR v.assignee_id = :me)")
SESSIONS = text(
    "SELECT s.visit_id, s.id, s.started_at, s.ended_at, s.upload_state, s.phase, "
    "GREATEST(s.started_at, s.ended_at) FROM field.session s "
    "WHERE s.workspace_id = core.current_workspace() AND s.visit_id = ANY(CAST(:ids AS uuid[])) "
    "ORDER BY s.started_at, s.id"
)
POINTS = text(
    "SELECT visit_id, point_id, number, label, lat, lon, radius_m FROM field.point "
    "WHERE workspace_id = core.current_workspace() AND session_id IS NULL AND kind = 'planned' "
    "AND visit_id = ANY(CAST(:ids AS uuid[])) ORDER BY visit_id, number"
)
PLANS = text(
    "SELECT id, name FROM field.test_plan WHERE workspace_id = core.current_workspace() "
    "AND archived_at IS NULL ORDER BY name, id"
)
PLAN = text(
    "SELECT id, name, steps FROM field.test_plan WHERE workspace_id = core.current_workspace() "
    "AND archived_at IS NULL AND id = :id"
)
INSERT = text(
    "INSERT INTO field.visit (id, workspace_id, assignee_id, title, origin, change_id, site_id, cell_ids, "
    "state, due_at, created_by, kind, reason, test_plan_id, tests, where_kind) VALUES (:id, "
    "core.current_workspace(), :assignee, :reason, :origin, :change, :site, CAST(:cells AS integer[]), "
    ":state, :due, core.current_user_id(), :kind, :reason, :plan, CAST(:tests AS text[]), :where)"
)
INSERT_POINT = text(
    "INSERT INTO field.point (id, workspace_id, visit_id, point_id, kind, number, label, lat, lon, radius_m) "
    "VALUES (:id, core.current_workspace(), :visit, :point, 'planned', :number, :label, :lat, :lon, :radius)"
)
ASSIGN = text(
    "UPDATE field.visit SET assignee_id = :assignee, state = 'assigned', version = version + 1 "
    "WHERE workspace_id = core.current_workspace() AND id = :id "
    "AND (CAST(:allowed AS integer[]) IS NULL OR version = ANY(CAST(:allowed AS integer[])))"
)
SESSION_COUNT = text(
    "SELECT count(*) FROM field.session WHERE workspace_id = core.current_workspace() AND visit_id = :id"
)
FIELD_ENGINEERS = text(
    "SELECT m.user_id, n.display_name FROM core.membership m "
    "JOIN core.member_names() n ON n.user_id = m.user_id "
    "WHERE m.workspace_id = core.current_workspace() AND m.role = 'field_engineer' AND m.ended_at IS NULL "
    "ORDER BY n.display_name, m.user_id LIMIT 201"
)
AUDIT = text(
    "INSERT INTO audit.event (workspace_id, actor, action, target, detail) VALUES (core.current_workspace(), "
    "COALESCE(core.current_user_id()::text, 'system'), :action, :target, CAST(:detail AS jsonb))"
)


@dataclass(frozen=True)
class VisitRow:
    id: UUID
    assignee_id: UUID | None
    kind: str
    reason: str
    cell_ids: list[int]
    due_at: datetime
    completed_at: datetime | None
    plan_id: UUID
    plan_name: str
    tests: list[str]
    where_kind: str
    route: dict[str, object] | None
    version: int
    site_id: UUID | None
    change_id: UUID | None


@dataclass(frozen=True)
class SessionRow:
    visit_id: UUID
    id: UUID
    started_at: datetime
    ended_at: datetime | None
    upload_state: str
    phase: str | None
    last_received_at: datetime


@dataclass(frozen=True)
class PointRow:
    visit_id: UUID
    point_id: UUID
    number: int
    label: str
    lat: float
    lon: float
    radius_m: float


async def day_visits(
    session: AsyncSession, start: datetime, end: datetime, me: UUID | None
) -> list[VisitRow]:
    return [VisitRow(*row) for row in await session.execute(DAY, {"start": start, "end": end, "me": me})]


async def one_visit(session: AsyncSession, visit_id: UUID, me: UUID | None) -> VisitRow | None:
    row = (await session.execute(ONE, {"id": visit_id, "me": me})).first()
    return None if row is None else VisitRow(*row)


async def sessions_of(session: AsyncSession, ids: Sequence[UUID]) -> list[SessionRow]:
    return [SessionRow(*row) for row in await session.execute(SESSIONS, {"ids": list(ids)})]


async def points_of(session: AsyncSession, ids: Sequence[UUID]) -> list[PointRow]:
    return [PointRow(*row) for row in await session.execute(POINTS, {"ids": list(ids)})]


async def plans(session: AsyncSession) -> list[tuple[UUID, str]]:
    return [(row[0], str(row[1])) for row in await session.execute(PLANS)]


async def plan_steps(session: AsyncSession, plan_id: UUID) -> list[str] | None:
    row = (await session.execute(PLAN, {"id": plan_id})).first()
    if row is None:
        return None
    steps = row[2] if isinstance(row[2], list) else []
    return [str(step) for step in steps]


async def insert_visit(session: AsyncSession, values: dict[str, object]) -> None:
    await session.execute(INSERT, values)


async def insert_point(session: AsyncSession, values: dict[str, object]) -> None:
    await session.execute(INSERT_POINT, values)


async def assign(session: AsyncSession, visit_id: UUID, assignee: UUID, allowed: list[int] | None) -> bool:
    result = await session.execute(ASSIGN, {"id": visit_id, "assignee": assignee, "allowed": allowed})
    return bool(getattr(result, "rowcount", 0))


async def session_count(session: AsyncSession, visit_id: UUID) -> int:
    return int(await session.scalar(SESSION_COUNT, {"id": visit_id}) or 0)


async def field_engineers(session: AsyncSession) -> list[tuple[UUID, str]]:
    return [(row[0], str(row[1])) for row in await session.execute(FIELD_ENGINEERS)]


async def audit(session: AsyncSession, action: str, target: str, detail: Mapping[str, object]) -> None:
    await session.execute(AUDIT, {"action": action, "target": target, "detail": json.dumps(detail)})


# Visit access for the web: the day's and one visit's rows with sessions and planned points, writes, audit.
