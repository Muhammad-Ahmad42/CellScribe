import json
from collections.abc import Mapping, Sequence
from datetime import date, datetime
from typing import cast
from uuid import UUID

from sqlalchemy import bindparam, text
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.types import Uuid

from cellscribe.core.events.outbox import OutboxEvent, append_event
from cellscribe.core.events.registry import EventType
from cellscribe.modules.analysis.models import RunRow
from cellscribe.modules.analysis.schemas import RunKind, RunScope, RunState, ScopeKind, StepKey

GET = text(
    "SELECT id, kind, scope_kind, day, scope, state, failed_step, started_by, health_score, superseded_by, "
    "started_at, finished_at, version, cell_count, job_id "
    "FROM analysis.run WHERE workspace_id = core.current_workspace() AND id = :id"
)
GET_LOCKED = text(
    "SELECT id, kind, scope_kind, day, scope, state, failed_step, started_by, health_score, superseded_by, "
    "started_at, finished_at, version, cell_count, job_id "
    "FROM analysis.run WHERE workspace_id = core.current_workspace() AND id = :id FOR UPDATE"
)
OF_DAY = text(
    "SELECT id, kind, scope_kind, day, scope, state, failed_step, started_by, health_score, superseded_by, "
    "started_at, finished_at, version, cell_count, job_id "
    "FROM analysis.run WHERE workspace_id = core.current_workspace() AND day = :day ORDER BY started_at, id"
)
INSERT = text(
    "INSERT INTO analysis.run (id, workspace_id, kind, scope_kind, day, scope, model_versions, state, "
    "failed_step, started_by, finished_at, cell_count) VALUES (:id, core.current_workspace(), :kind, "
    ":scope_kind, :day, CAST(:scope AS jsonb), CAST(:versions AS jsonb), :state, :failed_step, :started_by, "
    "CASE WHEN :state = 'failed' THEN now() END, :cell_count)"
)
SET_STATE = text(
    "UPDATE analysis.run SET state = :state, failed_step = :failed_step, "
    "finished_at = CASE WHEN :ended THEN now() ELSE NULL END "
    "WHERE workspace_id = core.current_workspace() AND id = :id"
)
SET_JOB = text(
    "UPDATE analysis.run SET job_id = :job WHERE workspace_id = core.current_workspace() AND id = :id"
)
SET_HEALTH = text(
    "UPDATE analysis.run SET health_score = :score WHERE workspace_id = core.current_workspace() AND id = :id"
)
SET_CELLS = text(
    "UPDATE analysis.run SET cell_count = :count WHERE workspace_id = core.current_workspace() AND id = :id"
)
BUMP = text(
    "UPDATE analysis.run SET version = version + 1 "
    "WHERE workspace_id = core.current_workspace() AND id = :id RETURNING version"
)
DAY_LOCK = text(
    "SELECT pg_advisory_xact_lock(hashtextextended('analysis.day:' || core.current_workspace()::text "
    "|| ':' || CAST(:day AS text), 0))"
)
ADD_LOAD = text(
    "INSERT INTO analysis.run_load (workspace_id, run_id, load_id) "
    "VALUES (core.current_workspace(), :run, :load) ON CONFLICT DO NOTHING"
)
RUN_LOADS = text(
    "SELECT run_id, load_id FROM analysis.run_load WHERE workspace_id = core.current_workspace() "
    "AND run_id = ANY(:runs) ORDER BY run_id, load_id"
).bindparams(bindparam("runs", type_=ARRAY(Uuid())))
READ_LOAD = text(
    "SELECT r.id FROM analysis.run r JOIN analysis.run_load l ON l.workspace_id = r.workspace_id "
    "AND l.run_id = r.id WHERE r.workspace_id = core.current_workspace() AND r.day = :day "
    "AND r.scope_kind = 'day' AND l.load_id = :load AND r.state IN ('running', 'done') "
    "AND r.superseded_by IS NULL LIMIT 1"
)
QUEUED_WHOLE_DAY = text(
    "SELECT id FROM analysis.run WHERE workspace_id = core.current_workspace() AND day = :day "
    "AND scope_kind = 'day' AND state = 'queued' LIMIT 1"
)


def run_of(data: Mapping[str, object]) -> RunRow:
    return RunRow(
        id=cast(UUID, data["id"]),
        kind=cast(RunKind, data["kind"]),
        scope_kind=cast(ScopeKind, data["scope_kind"]),
        day=cast(date, data["day"]),
        scope=RunScope.from_json(data["scope"]),
        state=cast(RunState, data["state"]),
        failed_step=cast(StepKey | None, data["failed_step"]),
        started_by=cast(UUID | None, data["started_by"]),
        health_score=cast(int | None, data["health_score"]),
        superseded_by=cast(UUID | None, data["superseded_by"]),
        started_at=cast(datetime, data["started_at"]),
        finished_at=cast(datetime | None, data["finished_at"]),
        version=cast(int, data["version"]),
        cell_count=cast(int, data["cell_count"]),
        job_id=cast(int | None, data["job_id"]),
    )


async def get_run(session: AsyncSession, run_id: UUID, *, lock: bool = False) -> RunRow | None:
    row = (await session.execute(GET_LOCKED if lock else GET, {"id": run_id})).first()
    return None if row is None else run_of(row._asdict())


async def runs_of_day(session: AsyncSession, day: date) -> list[RunRow]:
    return [run_of(row._asdict()) for row in (await session.execute(OF_DAY, {"day": day})).all()]


async def touch(session: AsyncSession, run_id: UUID) -> int:
    version = int(await session.scalar(BUMP, {"id": run_id}) or 0)
    await append_event(session, OutboxEvent(EventType.JOB_PROGRESS, "run", str(run_id), version))
    return version


async def insert_run(session: AsyncSession, values: dict[str, object]) -> None:
    body = {**values, "scope": json.dumps(values["scope"]), "versions": json.dumps(values["versions"])}
    await session.execute(INSERT, body)


async def set_state(
    session: AsyncSession, run_id: UUID, state: RunState, failed_step: StepKey | None = None
) -> None:
    ended = state in ("done", "failed", "cancelled", "superseded")
    await session.execute(
        SET_STATE, {"id": run_id, "state": state, "failed_step": failed_step, "ended": ended}
    )
    await touch(session, run_id)


async def set_job(session: AsyncSession, run_id: UUID, job_id: int) -> None:
    await session.execute(SET_JOB, {"id": run_id, "job": job_id})


async def set_health(session: AsyncSession, run_id: UUID, score: int | None) -> None:
    await session.execute(SET_HEALTH, {"id": run_id, "score": score})


async def set_cell_count(session: AsyncSession, run_id: UUID, count: int) -> None:
    await session.execute(SET_CELLS, {"id": run_id, "count": count})


async def lock_day(session: AsyncSession, day: date) -> None:
    await session.execute(DAY_LOCK, {"day": day})


async def add_loads(session: AsyncSession, run_id: UUID, loads: Sequence[UUID]) -> None:
    for load in loads:
        await session.execute(ADD_LOAD, {"run": run_id, "load": load})


async def loads_of(session: AsyncSession, run_ids: Sequence[UUID]) -> dict[UUID, list[UUID]]:
    found: dict[UUID, list[UUID]] = {}
    for row in (await session.execute(RUN_LOADS, {"runs": list(run_ids)})).all():
        found.setdefault(row.run_id, []).append(row.load_id)
    return found


async def whole_day_run_that_read(session: AsyncSession, day: date, load_id: UUID) -> UUID | None:
    found = await session.scalar(READ_LOAD, {"day": day, "load": load_id})
    return found if isinstance(found, UUID) else None


async def queued_whole_day_run(session: AsyncSession, day: date) -> UUID | None:
    found = await session.scalar(QUEUED_WHOLE_DAY, {"day": day})
    return found if isinstance(found, UUID) else None


# Run rows: insert, read under lock, state, version and event, the day lock, the loads a run read.
