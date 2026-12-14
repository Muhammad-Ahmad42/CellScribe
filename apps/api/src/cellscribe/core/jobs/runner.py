import asyncio
import contextlib
import logging
import secrets
from dataclasses import dataclass
from typing import Literal

from sqlalchemy.exc import DBAPIError

from cellscribe.core.jobs import repository
from cellscribe.core.jobs.context import JobContext, JobDeferredError, JobLockLostError
from cellscribe.core.jobs.registry import JobKind
from cellscribe.core.observability.telemetry import job_span

logger = logging.getLogger("cellscribe.jobs")

FailureCode = Literal["step_error", "timed_out"]


@dataclass(frozen=True)
class Timing:
    heartbeat_seconds: float = 30.0
    grace_seconds: float = 25.0
    poll_seconds: float = 2.0


@dataclass(frozen=True)
class Outcome:
    ok: bool = False
    error: str | None = None
    released: bool = False
    lost: bool = False
    deferred: int | None = None


def failure(code: FailureCode, context: JobContext, error: BaseException | None) -> Outcome:
    trace = secrets.token_hex(16)
    name = type(error).__name__ if error is not None else "none"
    logger.warning(
        "job %s (%s, workspace %s) failed: %s %s, trace %s",
        context.id,
        context.job.kind,
        context.workspace_id or "platform",
        code,
        name,
        trace,
    )
    return Outcome(error=f"{code} trace={trace} error={name}")


async def _beat(context: JobContext, every: float, task: asyncio.Task[None], lost: asyncio.Event) -> None:
    while True:
        await asyncio.sleep(every)
        try:
            async with context.transaction() as session:
                held = await repository.heartbeat(session, context.lock)
        except DBAPIError:
            logger.warning("job %s heartbeat failed; trying again", context.id)
            continue
        if not held:
            lost.set()
            task.cancel()
            return


def _drop_error(task: asyncio.Task[None]) -> None:
    if task.done() and not task.cancelled():
        task.exception()


async def _cancel(task: asyncio.Task[None]) -> None:
    task.cancel()
    with contextlib.suppress(asyncio.CancelledError, Exception):
        await task


def _result(task: asyncio.Task[None], context: JobContext, lost: asyncio.Event) -> Outcome:
    if lost.is_set() or task.cancelled():
        return Outcome(lost=True)
    error = task.exception()
    if isinstance(error, JobLockLostError):
        return Outcome(lost=True)
    if isinstance(error, JobDeferredError):
        return Outcome(deferred=error.seconds)
    if error is not None:
        return failure("step_error", context, error)
    return Outcome(ok=True)


async def _settle(
    task: asyncio.Task[None], kind: JobKind, stopping: asyncio.Event, timing: Timing
) -> Literal["done", "released", "timed_out"]:
    stop = asyncio.create_task(stopping.wait())
    try:
        done, _ = await asyncio.wait(
            {task, stop}, timeout=kind.timeout_seconds, return_when="FIRST_COMPLETED"
        )
        if task not in done and stop in done:
            done, _ = await asyncio.wait({task}, timeout=timing.grace_seconds)
            if task not in done:
                await _cancel(task)
                return "released"
        if task not in done:
            await _cancel(task)
            return "timed_out"
        return "done"
    finally:
        stop.cancel()


async def _traced(kind: JobKind, context: JobContext) -> None:
    with job_span(kind.name, "workspace" if context.workspace_id else "platform"):
        await kind.handler(context)


async def run_job(context: JobContext, kind: JobKind, stopping: asyncio.Event, timing: Timing) -> Outcome:
    lost = asyncio.Event()
    task = asyncio.create_task(_traced(kind, context))
    beat = asyncio.create_task(_beat(context, timing.heartbeat_seconds, task, lost))
    try:
        settled = await _settle(task, kind, stopping, timing)
    finally:
        await _cancel(beat)
    if lost.is_set():
        _drop_error(task)
        return Outcome(lost=True)
    if settled == "released":
        return Outcome(released=True)
    if settled == "timed_out":
        return failure("timed_out", context, None)
    return _result(task, context, lost)


# Runs one claimed job: a heartbeat every 30 s, a time limit, a graceful stop and an error without its text.
