import json
from collections.abc import Mapping, Sequence
from datetime import datetime
from typing import cast
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.analysis.models import StepRow
from cellscribe.modules.analysis.schemas import STEP_KEYS, StepKey, StepState
from cellscribe.modules.analysis.store.runs import touch

INIT = text(
    "INSERT INTO analysis.run_step (workspace_id, run_id, key) SELECT core.current_workspace(), :run, k "
    "FROM unnest(CAST(:keys AS text[])) AS k ON CONFLICT DO NOTHING"
)
STEPS = text(
    "SELECT key, state, started_at, finished_at, figure, warnings, failure, done_by_load "
    "FROM analysis.run_step WHERE workspace_id = core.current_workspace() AND run_id = :run"
)
START = text(
    "UPDATE analysis.run_step SET state = 'running', started_at = now(), finished_at = NULL, figure = NULL, "
    "warnings = '[]', failure = NULL "
    "WHERE workspace_id = core.current_workspace() AND run_id = :run AND key = :key"
)
FINISH = text(
    "UPDATE analysis.run_step SET state = 'done', finished_at = now(), figure = CAST(:figure AS jsonb), "
    "warnings = CAST(:warnings AS jsonb), failure = NULL "
    "WHERE workspace_id = core.current_workspace() AND run_id = :run AND key = :key"
)
FAIL = text(
    "UPDATE analysis.run_step SET state = 'failed', finished_at = now(), failure = CAST(:failure AS jsonb) "
    "WHERE workspace_id = core.current_workspace() AND run_id = :run AND key = :key"
)
MARK = text(
    "UPDATE analysis.run_step SET state = :state, started_at = NULL, finished_at = NULL, figure = NULL, "
    "warnings = '[]', failure = NULL WHERE workspace_id = core.current_workspace() AND run_id = :run "
    "AND key = ANY(CAST(:keys AS text[])) AND (state <> 'done' OR :all)"
)
BY_LOAD = text(
    "UPDATE analysis.run_step SET state = 'done', started_at = :at, finished_at = :at, "
    "figure = CAST(:figure AS jsonb), done_by_load = true "
    "WHERE workspace_id = core.current_workspace() AND run_id = :run AND key = :key"
)


def _json(value: Mapping[str, object] | None) -> str | None:
    return None if value is None else json.dumps(value)


def step_of(data: Mapping[str, object]) -> StepRow:
    return StepRow(
        key=cast(StepKey, data["key"]),
        state=cast(StepState, data["state"]),
        started_at=cast(datetime | None, data["started_at"]),
        finished_at=cast(datetime | None, data["finished_at"]),
        figure=cast(dict[str, object] | None, data["figure"]),
        warnings=cast(list[dict[str, object]], data["warnings"] or []),
        failure=cast(dict[str, object] | None, data["failure"]),
        done_by_load=bool(data["done_by_load"]),
    )


async def init_steps(session: AsyncSession, run_id: UUID) -> None:
    await session.execute(INIT, {"run": run_id, "keys": list(STEP_KEYS)})


async def steps_of(session: AsyncSession, run_id: UUID) -> dict[StepKey, StepRow]:
    rows = (await session.execute(STEPS, {"run": run_id})).all()
    return {cast(StepKey, row.key): step_of(row._asdict()) for row in rows}


async def start_step(session: AsyncSession, run_id: UUID, key: StepKey) -> None:
    await session.execute(START, {"run": run_id, "key": key})
    await touch(session, run_id)


async def finish_step(
    session: AsyncSession,
    run_id: UUID,
    key: StepKey,
    figure: Mapping[str, object] | None,
    warnings: Sequence[Mapping[str, object]],
) -> None:
    values = {"run": run_id, "key": key, "figure": _json(figure), "warnings": json.dumps(list(warnings))}
    await session.execute(FINISH, values)
    await touch(session, run_id)


async def fail_step(session: AsyncSession, run_id: UUID, key: StepKey, failure: Mapping[str, object]) -> None:
    await session.execute(FAIL, {"run": run_id, "key": key, "failure": json.dumps(failure)})
    await touch(session, run_id)


async def mark_steps(
    session: AsyncSession, run_id: UUID, keys: Sequence[StepKey], state: StepState, *, all_of: bool = False
) -> None:
    await session.execute(MARK, {"run": run_id, "keys": list(keys), "state": state, "all": all_of})
    await touch(session, run_id)


async def done_by_load(
    session: AsyncSession, run_id: UUID, key: StepKey, at: datetime, figure: Mapping[str, object] | None
) -> None:
    await session.execute(BY_LOAD, {"run": run_id, "key": key, "at": at, "figure": _json(figure)})


# Run steps: the eight rows of a run, started, finished, failed, marked not run, or done by the load.
