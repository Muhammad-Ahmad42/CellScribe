from dataclasses import dataclass
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.problems import NOT_FOUND, ProblemError
from cellscribe.modules.analysis.models import RunRow
from cellscribe.modules.analysis.schemas import LIVE_STATES, STEP_KEYS, StepKey
from cellscribe.modules.analysis.store import jobs, steps
from cellscribe.modules.analysis.store import runs as store
from cellscribe.modules.analysis.store.audit import audit_run
from cellscribe.modules.analysis.texts import RUN_NOT_RETRYABLE


@dataclass(frozen=True)
class RetryResult:
    job_id: int


async def _failed_step(session: AsyncSession, run: RunRow) -> StepKey | None:
    if run.failed_step is not None:
        return run.failed_step
    for key, row in (await steps.steps_of(session, run.id)).items():
        if row.state in ("running", "failed"):
            return key
    return None


async def _retryable(session: AsyncSession, run: RunRow) -> bool:
    if run.job_id is None:
        return False
    if run.state == "failed":
        return True
    if run.state not in LIVE_STATES:
        return False
    health = (await jobs.job_health(session, [run.job_id])).get(run.job_id)
    return health is not None and health.state == "failed"


async def retry_run(session: AsyncSession, run_id: UUID) -> RetryResult:
    run = await store.get_run(session, run_id, lock=True)
    if run is None:
        raise ProblemError(NOT_FOUND)
    if not await _retryable(session, run) or run.job_id is None:
        raise ProblemError(RUN_NOT_RETRYABLE)
    step = await _failed_step(session, run)
    failure = (await steps.steps_of(session, run_id)).get(step) if step else None
    if failure is not None and failure.failure and failure.failure.get("code") == "file_unreadable":
        raise ProblemError(RUN_NOT_RETRYABLE)
    if not await jobs.retry_job(session, run.job_id):
        raise ProblemError(RUN_NOT_RETRYABLE)
    await steps.mark_steps(session, run_id, STEP_KEYS, "waiting")
    await store.set_state(session, run_id, "queued")
    await audit_run(session, "run.step_retried", run_id, {"step": step or "unknown"})
    return RetryResult(run.job_id)


# Retrying a run: the dead-lettered job starts again from the failed step; an unreadable file is refused.
