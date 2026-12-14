from collections.abc import Sequence
from dataclasses import dataclass
from datetime import date
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.ids import uuid7
from cellscribe.modules.analysis import catalogue
from cellscribe.modules.analysis.schemas import RunKind, RunScope
from cellscribe.modules.analysis.store import jobs, steps
from cellscribe.modules.analysis.store import runs as store
from cellscribe.modules.analysis.store.audit import audit_run

ANALYSE = "analyse"


@dataclass(frozen=True)
class NewRun:
    day: date
    scope: RunScope
    started_by: UUID | None = None
    kind: RunKind = "ad_hoc"


@dataclass(frozen=True)
class CreatedRun:
    run_id: UUID
    job_id: int
    day: date


async def create_queued(session: AsyncSession, new: NewRun) -> CreatedRun:
    run_id = uuid7()
    versions = {"rules": await catalogue.rule_set_version(session)}
    scope = new.scope
    await store.insert_run(
        session,
        {
            "id": run_id,
            "kind": new.kind,
            "scope_kind": "day" if scope.whole_day else "scoped",
            "day": new.day,
            "scope": scope.to_json(),
            "versions": versions,
            "state": "queued",
            "failed_step": None,
            "started_by": new.started_by,
            "cell_count": len(scope.cell_ids or ()),
        },
    )
    await steps.init_steps(session, run_id)
    job = await jobs.enqueue(session, ANALYSE, {"run_id": str(run_id)}, f"{ANALYSE}:{run_id}")
    await store.set_job(session, run_id, job)
    return CreatedRun(run_id, job, new.day)


async def create_runs(session: AsyncSession, runs: Sequence[NewRun]) -> list[CreatedRun]:
    made = []
    for new in runs:
        await store.lock_day(session, new.day)
        made.append(await create_queued(session, new))
    for each, new in zip(made, runs, strict=True):
        detail = {"day": new.day.isoformat(), "kind": new.kind, "job_id": each.job_id}
        await audit_run(session, "run.started", each.run_id, detail)
    return made


# Creating queued runs with their steps and one job each, in the caller's transaction.
