from collections.abc import Sequence
from dataclasses import dataclass
from datetime import date, datetime
from typing import cast
from uuid import UUID

from sqlalchemy import bindparam, text
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.types import Date, DateTime, Text, Uuid

from cellscribe.modules.analysis.models import RunRow
from cellscribe.modules.analysis.store.runs import run_of

LIST = text(
    "SELECT id, kind, scope_kind, day, scope, state, failed_step, started_by, health_score, superseded_by, "
    "started_at, finished_at, version, cell_count, job_id FROM analysis.run "
    "WHERE workspace_id = core.current_workspace() "
    "AND kind <> 'verification' "
    "AND (CAST(:states AS text[]) IS NULL OR state = ANY(CAST(:states AS text[]))) "
    "AND (CAST(:triggers AS text[]) IS NULL OR scope ->> 'trigger' = ANY(CAST(:triggers AS text[]))) "
    "AND (CAST(:day AS date) IS NULL OR day = CAST(:day AS date)) "
    "AND (CAST(:after_at AS timestamptz) IS NULL OR (started_at, day, id) < "
    "(CAST(:after_at AS timestamptz), CAST(:after_day AS date), CAST(:after_id AS uuid))) "
    "ORDER BY started_at DESC, day DESC, id DESC LIMIT :limit"
).bindparams(
    bindparam("states", type_=ARRAY(Text())),
    bindparam("triggers", type_=ARRAY(Text())),
    bindparam("after_at", type_=DateTime(timezone=True)),
    bindparam("after_day", type_=Date()),
    bindparam("after_id", type_=Uuid()),
)
COUNTS = text(
    "SELECT run_id, severity, count(*) AS n FROM analysis.issue "
    "WHERE workspace_id = core.current_workspace() AND run_id = ANY(:runs) GROUP BY run_id, severity"
).bindparams(bindparam("runs", type_=ARRAY(Uuid())))
STEP_FACTS = text(
    "SELECT run_id, key, state, failure FROM analysis.run_step WHERE workspace_id = core.current_workspace() "
    "AND run_id = ANY(:runs) AND (key = 'rank_impact' OR failure IS NOT NULL)"
).bindparams(bindparam("runs", type_=ARRAY(Uuid())))
STARTS = text(
    "SELECT id, started_at FROM analysis.run "
    "WHERE workspace_id = core.current_workspace() AND id = ANY(:runs)"
).bindparams(bindparam("runs", type_=ARRAY(Uuid())))
EPISODES = text(
    "SELECT (SELECT count(*) FROM analysis.episode_group WHERE workspace_id = core.current_workspace() "
    "AND run_id = :run) AS groups, (SELECT count(DISTINCT cell_id) FROM analysis.issue "
    "WHERE workspace_id = core.current_workspace() AND run_id = :run AND group_id IS NOT NULL) AS cells"
)


@dataclass(frozen=True)
class ListFilter:
    states: tuple[str, ...] | None
    triggers: tuple[str, ...] | None
    day: date | None


@dataclass(frozen=True)
class StepFact:
    state: str
    failure: dict[str, object] | None


async def list_runs(
    session: AsyncSession, found: ListFilter, after: tuple[datetime, date, UUID] | None, limit: int
) -> list[RunRow]:
    values = {
        "states": None if found.states is None else list(found.states),
        "triggers": None if found.triggers is None else list(found.triggers),
        "day": found.day,
        "after_at": None if after is None else after[0],
        "after_day": None if after is None else after[1],
        "after_id": None if after is None else after[2],
        "limit": limit,
    }
    return [run_of(row._asdict()) for row in (await session.execute(LIST, values)).all()]


async def severity_counts(session: AsyncSession, runs: Sequence[UUID]) -> dict[UUID, dict[str, int]]:
    found: dict[UUID, dict[str, int]] = {}
    for row in (await session.execute(COUNTS, {"runs": list(runs)})).all():
        found.setdefault(row.run_id, {})[str(row.severity)] = int(row.n)
    return found


async def step_facts(session: AsyncSession, runs: Sequence[UUID]) -> dict[UUID, dict[str, StepFact]]:
    found: dict[UUID, dict[str, StepFact]] = {}
    for row in (await session.execute(STEP_FACTS, {"runs": list(runs)})).all():
        fact = StepFact(str(row.state), cast(dict[str, object] | None, row.failure))
        found.setdefault(row.run_id, {})[str(row.key)] = fact
    return found


async def started_at_of(session: AsyncSession, runs: Sequence[UUID]) -> dict[UUID, datetime]:
    if not runs:
        return {}
    rows = (await session.execute(STARTS, {"runs": list(runs)})).all()
    return {row.id: row.started_at for row in rows}


async def episode_counts(session: AsyncSession, run_id: UUID) -> tuple[int, int]:
    row = (await session.execute(EPISODES, {"run": run_id})).one()
    return int(row.groups), int(row.cells)


# Read queries of the runs API: the filtered page of runs, severity counts, step facts and episode counts.
