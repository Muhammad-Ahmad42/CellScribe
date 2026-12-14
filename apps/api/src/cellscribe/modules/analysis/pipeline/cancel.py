import importlib
from dataclasses import dataclass
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.problems import NOT_FOUND, ProblemError
from cellscribe.modules.analysis.models import RunRow
from cellscribe.modules.analysis.schemas import ANALYSE_STEPS, LATER_STEPS, LIVE_STATES, RunState
from cellscribe.modules.analysis.store import issues, jobs, steps
from cellscribe.modules.analysis.store import runs as store
from cellscribe.modules.analysis.store.audit import audit_run
from cellscribe.modules.analysis.texts import RUN_NOT_CANCELLABLE

AFTER_READ = (*ANALYSE_STEPS, *LATER_STEPS)


@dataclass(frozen=True)
class CancelResult:
    state: RunState


async def _has_notes(session: AsyncSession, run_id: UUID) -> bool:
    ai = importlib.import_module("cellscribe.modules.ai.service")
    return bool(await ai.run_has_notes(session, run_id))


async def cancel_now(session: AsyncSession, run: RunRow) -> None:
    if not await _has_notes(session, run.id):
        await issues.clear_results(session, run.id, run.day)
    await steps.mark_steps(session, run.id, AFTER_READ, "not_run", all_of=True)
    await store.set_state(session, run.id, "cancelled")
    await audit_run(session, "run.cancelled", run.id, {"day": run.day.isoformat()})


async def _job_is_dead(session: AsyncSession, run: RunRow) -> bool:
    if run.job_id is None:
        return True
    health = (await jobs.job_health(session, [run.job_id])).get(run.job_id)
    return health is None or health.state == "failed"


async def cancel_run(session: AsyncSession, run_id: UUID) -> CancelResult:
    run = await store.get_run(session, run_id, lock=True)
    if run is None:
        raise ProblemError(NOT_FOUND)
    if run.state not in LIVE_STATES:
        raise ProblemError(RUN_NOT_CANCELLABLE)
    now = run.state == "queued" or await _job_is_dead(session, run)
    if now:
        await cancel_now(session, run)
    elif run.state == "running":
        await store.set_state(session, run_id, "stopping")
    await audit_run(session, "run.cancel_requested", run_id, {"state": run.state})
    return CancelResult("cancelled" if now else "stopping")


# Cancelling a run: a queued or abandoned run ends at once, a running one stops between steps.
