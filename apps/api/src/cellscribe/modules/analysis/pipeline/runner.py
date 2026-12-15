import logging
import secrets
from collections.abc import Awaitable, Callable
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.jobs.context import JobContext, JobDeferredError, JobLockLostError
from cellscribe.modules.analysis.models import RunRow, StepRow
from cellscribe.modules.analysis.pipeline.cancel import cancel_now
from cellscribe.modules.analysis.pipeline.causes_step import find_causes
from cellscribe.modules.analysis.pipeline.compare_step import compare_baselines
from cellscribe.modules.analysis.pipeline.match_step import match_signatures
from cellscribe.modules.analysis.pipeline.note_handover import enqueue_notes
from cellscribe.modules.analysis.pipeline.outcome import StepOutcome
from cellscribe.modules.analysis.pipeline.rank_step import rank_impact
from cellscribe.modules.analysis.pipeline.read_step import read_files
from cellscribe.modules.analysis.pipeline.retrain import enqueue_retrain
from cellscribe.modules.analysis.schemas import ANALYSE_STEPS, LIVE_STATES, STEP_KEYS, StepKey
from cellscribe.modules.analysis.store import jobs, steps
from cellscribe.modules.analysis.store import runs as store
from cellscribe.modules.analysis.store.audit import audit_run
from cellscribe.modules.analysis.texts import attempts_exhausted_text

logger = logging.getLogger("cellscribe.jobs")
Step = Callable[[AsyncSession, RunRow], Awaitable[StepOutcome]]
BODIES: dict[StepKey, Step] = {
    "compare_baselines": compare_baselines,
    "match_signatures": match_signatures,
    "rank_impact": rank_impact,
    "find_causes": find_causes,
}


async def begin(context: JobContext, run_id: UUID) -> RunRow | None:
    async with context.transaction() as session:
        run = await store.get_run(session, run_id, lock=True)
        if run is None or run.state not in LIVE_STATES:
            return None
        if run.state == "stopping":
            await cancel_now(session, run)
            return None
        if run.state == "queued":
            await store.set_state(session, run_id, "running")
        return run


async def _open_step(context: JobContext, run_id: UUID, key: StepKey) -> str:
    async with context.transaction() as session:
        run = await store.get_run(session, run_id, lock=True)
        if run is None or run.state not in LIVE_STATES:
            return "stop"
        if run.state == "stopping":
            await cancel_now(session, run)
            return "stop"
        if (await steps.steps_of(session, run_id))[key].state == "done":
            return "skip"
        await steps.start_step(session, run_id, key)
        return "go"


async def execute(context: JobContext, run: RunRow, key: StepKey) -> bool:
    await context.set_step(key)
    verdict = await _open_step(context, run.id, key)
    if verdict != "go":
        return verdict == "skip"
    async with context.transaction() as session:
        outcome = await BODIES[key](session, run)
        await steps.finish_step(session, run.id, key, outcome.figure, outcome.warnings)
    return True


async def _prepare(context: JobContext, run: RunRow) -> None:
    async with context.transaction() as session:
        if (await steps.steps_of(session, run.id))["read_files"].state != "done":
            await read_files(session, run)


async def finalize(context: JobContext, run_id: UUID) -> None:
    async with context.transaction() as session:
        run = await store.get_run(session, run_id, lock=True)
        if run is None:
            return
        if run.state == "stopping":
            await cancel_now(session, run)
            return
        await enqueue_retrain(session, run_id)
        await enqueue_notes(session, run_id)


def failing_step(rows: dict[StepKey, StepRow]) -> StepKey:
    for each in STEP_KEYS:
        if rows[each].state == "running":
            return each
    return next(each for each in STEP_KEYS if rows[each].state != "done")


async def record_failure(context: JobContext, run_id: UUID) -> None:
    async with context.transaction() as session:
        health = (await jobs.job_health(session, [context.id])).get(context.id)
        run = await store.get_run(session, run_id, lock=True)
        if health is None or health.attempts < health.max_attempts or run is None:
            return
        if run.state not in LIVE_STATES:
            return
        rows = await steps.steps_of(session, run_id)
        key = failing_step(rows)
        trace = secrets.token_hex(16)
        logger.warning("run %s failed at %s after %s attempts, trace %s", run_id, key, health.attempts, trace)
        failure = {
            "code": "attempts_exhausted",
            "text": attempts_exhausted_text(health.attempts),
            "file_name": None,
            "load_id": None,
            "rows_rejected": None,
            "attempts": health.attempts,
            "trace_id": trace,
        }
        await steps.fail_step(session, run_id, key, failure)
        await steps.mark_steps(session, run_id, [k for k in STEP_KEYS if k != key], "not_run")
        await store.set_state(session, run_id, "failed", key)
        await audit_run(session, "run.failed", run_id, {"code": "attempts_exhausted", "step": key})


async def analyse_run(context: JobContext, run_id: UUID) -> None:
    run = await begin(context, run_id)
    if run is None:
        return
    try:
        await _prepare(context, run)
        for key in ANALYSE_STEPS:
            if not await execute(context, run, key):
                return
        await finalize(context, run_id)
    except (JobDeferredError, JobLockLostError):
        raise
    except Exception:
        await record_failure(context, run_id)
        raise


# The run's job: begin, read the files, each analyse step with a stop check between, then finish or fail.
