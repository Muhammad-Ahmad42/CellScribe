from collections.abc import Sequence
from dataclasses import dataclass
from datetime import datetime
from typing import Any, cast
from uuid import UUID

from sqlalchemy import Row, bindparam, text
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.types import Uuid

from cellscribe.modules.normalisation.load_schemas import LoadRun, RunRef, RunStateName, SeverityCounts

RUNS = text(
    "SELECT DISTINCT ON (load_id) load_id, run_id, state, finished_at, issues_all, issues_critical, "
    "issues_major, issues_minor FROM analysis.load_run WHERE load_id = ANY(:ids) "
    "ORDER BY load_id, (state = 'superseded'), started_at DESC, run_id DESC"
).bindparams(bindparam("ids", type_=ARRAY(Uuid())))


@dataclass(frozen=True)
class RunFound:
    id: UUID
    state: RunStateName
    finished_at: datetime | None = None
    counts: SeverityCounts | None = None


def _counts(row: Row[Any]) -> SeverityCounts | None:
    if row.issues_all is None:
        return None
    return SeverityCounts(
        all=row.issues_all, critical=row.issues_critical, major=row.issues_major, minor=row.issues_minor
    )


async def runs_for_loads(session: AsyncSession, loads: Sequence[UUID]) -> dict[UUID, RunFound]:
    if not loads:
        return {}
    rows = (await session.execute(RUNS, {"ids": list(loads)})).all()
    return {
        row.load_id: RunFound(row.run_id, cast(RunStateName, row.state), row.finished_at, _counts(row))
        for row in rows
    }


def load_run(found: RunFound | None) -> LoadRun | None:
    return (
        None
        if found is None
        else LoadRun(id=found.id, state=found.state, finished_at=found.finished_at, issue_counts=found.counts)
    )


def run_ref(found: RunFound | None) -> RunRef | None:
    return None if found is None else RunRef(id=found.id, state=found.state)


# Each load's run from analysis's published view analysis.load_run, with its finish time and issue counts.
