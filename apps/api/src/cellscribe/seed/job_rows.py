from datetime import datetime

from psycopg.types.json import Jsonb

from cellscribe.core.ids import uuid7
from cellscribe.seed.clock import Shift
from cellscribe.seed.records import Job

LOCK_OWNER = "seed"
TRACE_LENGTH = 32
HEX = frozenset("0123456789abcdef")


def failure_text(trace: str | None) -> str | None:
    if not trace or not set(trace) <= HEX or len(trace) > TRACE_LENGTH:
        return None
    return f"step_error trace={trace.ljust(TRACE_LENGTH, '0')} error=seed"


def job_values(job: Job, shift: Shift, now: datetime) -> tuple[object, ...]:
    running = job.state == "running"
    failed = job.state == "failed"
    return (
        job.id,
        job.workspace,
        job.kind,
        Jsonb({name: str(value) for name, value in job.payload.items()}),
        shift.at(job.run_after),
        job.attempts,
        job.max_attempts,
        LOCK_OWNER if running else None,
        now if running else None,
        uuid7() if running else None,
        job.step,
        shift.at(job.created_at),
        shift.at(job.failed_at) if failed and job.failed_at else None,
        failure_text(job.trace) if failed else None,
    )


# The values of one core.job row: a running job holds a fresh lock, a failed one the failure text F4 reads.
