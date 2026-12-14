from collections.abc import Mapping, Sequence
from typing import Any
from uuid import UUID

from sqlalchemy import TextClause, text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.field.phone.schemas_upload import UploadCount, UploadStatus

VISIT_FOR_SESSION = text(
    "SELECT v.id, v.change_id, v.state, c.status AS change_status, c.done_at, "
    "(v.assignee_id = :me) AS mine FROM field.visit v "
    "LEFT JOIN workflow.change c ON c.workspace_id = v.workspace_id AND c.id = v.change_id "
    "WHERE v.workspace_id = core.current_workspace() AND v.id = :id "
    "AND (v.assignee_id = :me OR EXISTS (SELECT 1 FROM audit.event e "
    "WHERE e.workspace_id = v.workspace_id AND e.target = 'field.visit:' || v.id::text "
    "AND e.action = 'visit.assigned' AND e.detail ->> 'previous_assignee_id' = CAST(:me AS text))) "
    "FOR UPDATE OF v"
)
PLAN_EXISTS = text("SELECT 1 FROM field.test_plan WHERE workspace_id = core.current_workspace() AND id = :id")
SESSION_BY_ID = text(
    "SELECT s.id, s.expected_samples, s.expected_results FROM field.session s "
    "JOIN field.device d ON d.workspace_id = s.workspace_id AND d.id = s.device_id "
    "WHERE s.workspace_id = core.current_workspace() AND s.id = :id AND d.user_id = :me"
)
INSERT_SESSION = text(
    "INSERT INTO field.session (id, workspace_id, visit_id, device_id, plan_id, state, started_at, "
    "ended_at, expected_samples, expected_results, upload_state, phone_model, os_version, app_version, "
    "server_name, battery_start_pct, battery_end_pct, nr_reporting, phase) "
    "VALUES (:id, core.current_workspace(), :visit, :device, :plan, 'finished', :started, :ended, "
    ":samples, :results, 'receiving', :model, :os, :app, :server, :battery_start, :battery_end, "
    ":nr, :phase) ON CONFLICT (id) DO NOTHING RETURNING id"
)
INSERT_POINT = text(
    "INSERT INTO field.point (id, workspace_id, visit_id, session_id, point_id, kind, number, label, "
    "lat, lon, taken_at, accuracy_m, distance_m) VALUES (:id, core.current_workspace(), :visit, "
    ":session, :point, :kind, :number, :label, :lat, :lon, :taken, :accuracy, :distance) "
    "ON CONFLICT DO NOTHING"
)
START_VISIT = text(
    "UPDATE field.visit SET state = 'in_progress', version = version + 1 "
    "WHERE workspace_id = core.current_workspace() AND id = :id AND state = 'assigned'"
)
SESSION_POINTS = text(
    "SELECT point_id FROM field.point WHERE workspace_id = core.current_workspace() AND session_id = :id"
)
COUNT_SAMPLES = text(
    "SELECT count(*) FROM field.sample WHERE workspace_id = core.current_workspace() AND session_id = :id"
)
COUNT_RESULTS = text(
    "SELECT count(*) FROM field.test_result "
    "WHERE workspace_id = core.current_workspace() AND session_id = :id"
)
COMPLETE = text(
    "UPDATE field.session SET upload_state = 'complete', state = 'uploaded' "
    "WHERE workspace_id = core.current_workspace() AND id = :id AND upload_state = 'receiving'"
)
FINISH_LOCK = text(
    "SELECT completed_at FROM field.visit WHERE workspace_id = core.current_workspace() "
    "AND id = :id AND assignee_id = :me FOR UPDATE"
)
FINISH = text(
    "UPDATE field.visit SET completed_at = :at, state = 'done', version = version + 1 "
    "WHERE workspace_id = core.current_workspace() AND id = :id"
)


async def first(
    session: AsyncSession, query: TextClause, values: Mapping[str, object]
) -> Mapping[str, Any] | None:
    found = (await session.execute(query, dict(values))).first()
    return None if found is None else dict(found._mapping)


async def run(session: AsyncSession, query: TextClause, values: Mapping[str, object]) -> None:
    await session.execute(query, dict(values))


async def inserted(session: AsyncSession, query: TextClause, values: Mapping[str, object]) -> int:
    return len((await session.execute(query, dict(values))).all())


async def point_ids(session: AsyncSession, session_id: UUID) -> set[UUID]:
    found = await session.execute(SESSION_POINTS, {"id": session_id})
    return {row[0] for row in found}


async def status_of(session: AsyncSession, session_id: UUID, expected: Sequence[int]) -> UploadStatus:
    values = {"id": session_id}
    samples = int(await session.scalar(COUNT_SAMPLES, values) or 0)
    results = int(await session.scalar(COUNT_RESULTS, values) or 0)
    done = samples >= expected[0] and results >= expected[1]
    if done:
        await session.execute(COMPLETE, values)
    return UploadStatus(
        id=session_id,
        state="complete" if done else "receiving",
        samples=UploadCount(expected=expected[0], received=samples),
        results=UploadCount(expected=expected[1], received=results),
    )


# The phone's upload SQL: the session and its points, the visit's start and finish, and the counts.
