from collections.abc import Sequence
from dataclasses import dataclass
from datetime import datetime
from uuid import UUID

from sqlalchemy import Row, bindparam, text
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.types import BigInteger

PAGE = text(
    "SELECT id, kind, step, state, state_rank, attempts, max_attempts, run_after, queued_at, started_at, "
    "failed_at, failure_code, failure_trace FROM core.job_page(:state, :rank, :after, :limit)"
)
COUNTS = text("SELECT running, waiting, failed, oldest_waiting_at FROM core.job_counts()")
STATUS = text(
    "SELECT id, kind, step, state, 0 AS state_rank, attempts, max_attempts, run_after, queued_at, "
    "started_at, failed_at, NULL::text AS failure_code, NULL::text AS failure_trace "
    "FROM core.job_status(ARRAY[CAST(:id AS bigint)])"
)
RETRY = text("SELECT core.retry_job(:id)")
SUBJECTS = text("SELECT id, kind, ids FROM core.job_subjects(:ids)").bindparams(
    bindparam("ids", type_=ARRAY(BigInteger()))
)


@dataclass(frozen=True)
class JobRow:
    id: int
    kind: str
    step: str | None
    state: str
    state_rank: int
    attempts: int
    max_attempts: int
    run_after: datetime
    queued_at: datetime
    started_at: datetime | None
    failed_at: datetime | None
    failure_code: str | None
    failure_trace: str | None


@dataclass(frozen=True)
class Counts:
    running: int
    waiting: int
    failed: int
    oldest_waiting_at: datetime | None


def _job(row: Row[tuple[object, ...]]) -> JobRow:
    return JobRow(**row._asdict())


async def page(
    session: AsyncSession, state: str | None, after: tuple[int, int] | None, limit: int
) -> list[JobRow]:
    rank, last = after if after is not None else (None, None)
    params = {"state": state, "rank": rank, "after": last, "limit": limit}
    return [_job(row) for row in (await session.execute(PAGE, params)).all()]


async def counts(session: AsyncSession) -> Counts:
    row = (await session.execute(COUNTS)).one()
    return Counts(int(row.running), int(row.waiting), int(row.failed), row.oldest_waiting_at)


async def status(session: AsyncSession, job_id: int) -> JobRow | None:
    row = (await session.execute(STATUS, {"id": job_id})).first()
    return None if row is None else _job(row)


def _ids(found: object) -> dict[str, UUID]:
    if not isinstance(found, dict):
        return {}
    return {str(key): UUID(str(value)) for key, value in found.items()}


async def payload_ids(
    session: AsyncSession, job_ids: Sequence[int]
) -> list[tuple[int, str, dict[str, UUID]]]:
    rows = (await session.execute(SUBJECTS, {"ids": list(job_ids)})).all()
    return [(int(row.id), str(row.kind), _ids(row.ids)) for row in rows]


async def retry(session: AsyncSession, job_id: int) -> bool:
    return bool(await session.scalar(RETRY, {"id": job_id}))


# F4's reads and the retry, only through core.job_page, job_counts, job_status, job_subjects and retry_job.
