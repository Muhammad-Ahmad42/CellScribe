from collections.abc import Mapping, Sequence
from datetime import datetime
from typing import Any
from uuid import UUID

from sqlalchemy import TextClause, text
from sqlalchemy.ext.asyncio import AsyncSession

Row = Mapping[str, Any]
COLUMNS = (
    "v.id, v.kind, v.reason, v.state, v.due_at, v.created_at, v.completed_at, v.version, v.cell_ids, "
    "v.change_id, v.test_plan_id, v.tests, v.where_kind, v.route, v.assignee_id, "
    "s.code AS site_code, s.lat AS site_lat, s.lon AS site_lon, tp.name AS plan_name"
)
SOURCE = (
    "FROM field.visit v "
    "LEFT JOIN net.site s ON s.workspace_id = v.workspace_id AND s.id = v.site_id "
    "LEFT JOIN field.test_plan tp ON tp.workspace_id = v.workspace_id AND tp.id = v.test_plan_id "
)
ASSIGNED = (
    "WHERE v.workspace_id = core.current_workspace() AND v.assignee_id = :me "
    "AND (CAST(:since AS timestamptz) IS NOT NULL OR v.completed_at IS NULL OR v.completed_at > :horizon) "
    "AND (CAST(:since AS timestamptz) IS NULL OR v.created_at > :since OR EXISTS ("
    "SELECT 1 FROM audit.event e WHERE e.workspace_id = v.workspace_id "
    "AND e.target = 'field.visit:' || v.id::text AND e.at > :since)) "
)
AFTER_CURSOR = (
    "AND (coalesce(v.due_at, v.created_at), v.id) > (CAST(:cur_due AS timestamptz), CAST(:cur_id AS uuid)) "
)
PAGE = text(
    f"SELECT {COLUMNS} {SOURCE} {ASSIGNED} "
    f"AND (CAST(:cur_id AS uuid) IS NULL OR {AFTER_CURSOR[4:]}) "
    "ORDER BY coalesce(v.due_at, v.created_at), v.id LIMIT :limit"
)
COUNTS = text(f"SELECT v.state, count(*) AS n {SOURCE} {ASSIGNED} GROUP BY v.state")
ONE = text(
    f"SELECT {COLUMNS} {SOURCE} WHERE v.workspace_id = core.current_workspace() "
    "AND v.id = :id AND v.assignee_id = :me"
)
REMOVED = text(
    "SELECT DISTINCT v.id FROM audit.event e JOIN field.visit v ON v.workspace_id = e.workspace_id "
    "AND e.target = 'field.visit:' || v.id::text "
    "WHERE e.workspace_id = core.current_workspace() AND e.action = 'visit.assigned' AND e.at > :since "
    "AND e.detail ->> 'previous_assignee_id' = CAST(:me AS text) AND v.assignee_id IS DISTINCT FROM :me"
)
SESSIONS = text(
    "SELECT visit_id, id, started_at, ended_at, upload_state, phase FROM field.session "
    "WHERE workspace_id = core.current_workspace() AND visit_id = ANY(:ids) ORDER BY started_at"
)
POINTS = text(
    "SELECT visit_id, point_id, number, label, lat, lon, radius_m FROM field.point "
    "WHERE workspace_id = core.current_workspace() AND visit_id = ANY(:ids) AND session_id IS NULL "
    "AND kind = 'planned' AND lat IS NOT NULL AND lon IS NOT NULL ORDER BY number"
)
CELLS = text(
    "SELECT id, name, sector, band, pci, azimuth_deg FROM net.cell "
    "WHERE workspace_id = core.current_workspace() AND id = ANY(:ids)"
)
CHANGES = text(
    "SELECT id, title, ticket_ref, status, planned_at, done_at, window_days FROM workflow.change "
    "WHERE workspace_id = core.current_workspace() AND id = ANY(:ids)"
)
NAMES = text("SELECT user_id, display_name FROM core.member_names()")
NOW = text("SELECT clock_timestamp()")


async def rows(session: AsyncSession, query: TextClause, values: Mapping[str, object]) -> list[Row]:
    return [dict(row._mapping) for row in await session.execute(query, dict(values))]


def window(me: UUID, since: datetime | None, horizon: datetime) -> dict[str, object]:
    return {"me": me, "since": since, "horizon": horizon}


async def server_now(session: AsyncSession) -> datetime:
    found = await session.scalar(NOW)
    if not isinstance(found, datetime):
        raise TypeError("the database gave no time")
    return found


async def by_ids(session: AsyncSession, query: TextClause, ids: Sequence[UUID | int]) -> list[Row]:
    return await rows(session, query, {"ids": list(ids)})


# The phone's visit reads: the assigned page and counts, tombstones, and the parts a visit is built from.
