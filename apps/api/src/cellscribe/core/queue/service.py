from datetime import UTC, datetime
from typing import Literal, cast

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.checks import role_list_text
from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.authz.registry import required_roles_text
from cellscribe.core.events.progress import job_progress
from cellscribe.core.jobs.registry import JobRegistry, JobSubject
from cellscribe.core.problems import NOT_FOUND, ProblemError, ProblemType
from cellscribe.core.queue import repository
from cellscribe.core.queue.cursor import MAX_ID, decode_cursor, encode_cursor
from cellscribe.core.queue.repository import JobRow
from cellscribe.core.queue.schemas import (
    FailureCode,
    JobFailure,
    JobRef,
    JobRetryAccepted,
    JobsSummary,
    JobState,
    QueueJob,
    QueueJobPage,
    WithheldAction,
)
from cellscribe.core.queue.subjects import files_in_progress, job_file, job_target, resolve

JOB_NOT_FAILED = ProblemType("/problems/job-not-failed", "Nothing to retry", 409)
NOT_FAILED_DETAIL = "This job is no longer failed."
LISTED_STATES = ("waiting", "running", "failed")


def _actions(row: JobRow, held: frozenset[Capability]) -> tuple[list[Literal["retry"]], list[WithheldAction]]:
    if row.state != "failed":
        return [], []
    if Capability.JOBS_RETRY in held:
        return ["retry"], []
    roles = required_roles_text(Capability.JOBS_RETRY)
    reason = f"This needs the {role_list_text(roles)} role."
    withheld = WithheldAction(
        action="retry", code="missing_capability", reason=reason, required_roles=list(roles)
    )
    return [], [withheld]


def _failure(row: JobRow) -> JobFailure | None:
    if row.state != "failed" or row.failure_code is None:
        return None
    trace = row.failure_trace or f"job-{row.id}"
    return JobFailure(code=cast(FailureCode, row.failure_code), trace_id=trace)


def queue_job(
    row: JobRow, registry: JobRegistry, held: frozenset[Capability], subject: JobSubject | None = None
) -> QueueJob:
    allowed, withheld = _actions(row, held)
    return QueueJob(
        id=str(row.id),
        label=registry.label(row.kind),
        step=registry.step_text(row.kind, row.step),
        state=cast(JobState, row.state),
        attempts=row.attempts,
        max_attempts=row.max_attempts,
        run_after=row.run_after,
        queued_at=row.queued_at,
        started_at=row.started_at if row.state == "running" else None,
        failed_at=row.failed_at,
        file=job_file(subject),
        target=job_target(subject),
        failure=_failure(row),
        allowed_actions=allowed,
        withheld_actions=withheld,
    )


async def list_jobs(
    context: WorkspaceContext, registry: JobRegistry, state: JobState | None, limit: int, cursor: str | None
) -> QueueJobPage:
    after = decode_cursor(cursor)
    async with context.transaction() as session:
        rows = await repository.page(session, state, after, limit + 1)
        shown, more = rows[:limit], len(rows) > limit
        subjects = await resolve(session, registry, [row.id for row in shown])
    following = encode_cursor(shown[-1].state_rank, shown[-1].id) if more and shown else None
    data = [queue_job(row, registry, context.capabilities, subjects.get(row.id)) for row in shown]
    return QueueJobPage(data=data, next_cursor=following)


async def summary(context: WorkspaceContext, registry: JobRegistry) -> JobsSummary:
    async with context.transaction() as session:
        found = await repository.counts(session)
        files = await files_in_progress(session, registry)
    return JobsSummary(
        running=found.running,
        waiting=found.waiting,
        failed=found.failed,
        oldest_waiting_at=found.oldest_waiting_at,
        files_in_progress=files,
        checked_at=datetime.now(UTC),
    )


async def retry(
    session: AsyncSession, context: WorkspaceContext, registry: JobRegistry, job_id: int
) -> JobRetryAccepted:
    if not 0 < job_id <= MAX_ID:
        raise ProblemError(NOT_FOUND)
    before = await repository.status(session, job_id)
    if before is None:
        raise ProblemError(NOT_FOUND)
    if before.state != "failed" or not await repository.retry(session, job_id):
        raise ProblemError(JOB_NOT_FAILED, NOT_FAILED_DETAIL)
    await job_progress(session, job_id)
    after = await repository.status(session, job_id)
    if after is None or after.state not in LISTED_STATES:
        raise ProblemError(NOT_FOUND)
    subjects = await resolve(session, registry, [job_id])
    queued = queue_job(after, registry, context.capabilities, subjects.get(job_id))
    return JobRetryAccepted(queued=queued, job=JobRef(id=str(job_id)))


# F4's rules: open jobs in F4's order with labels, steps, failure codes and actions; a retry from failed only.
