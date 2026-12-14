from collections.abc import Mapping, Sequence

from sqlalchemy import bindparam, text
from sqlalchemy.dialects.postgresql import ARRAY, JSONB
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.types import BigInteger

from cellscribe.modules.analysis.models import JobHealth

ENQUEUE = text("SELECT core.enqueue_job(:kind, :payload, :dedupe, NULL)").bindparams(
    bindparam("payload", type_=JSONB())
)
STATUS = text("SELECT id, state, attempts, max_attempts FROM core.job_status(:ids)").bindparams(
    bindparam("ids", type_=ARRAY(BigInteger()))
)
RETRY = text("SELECT core.retry_job(:id)")


async def enqueue(session: AsyncSession, kind: str, payload: Mapping[str, object], dedupe: str) -> int:
    return int(await session.scalar(ENQUEUE, {"kind": kind, "payload": dict(payload), "dedupe": dedupe}))


async def job_health(session: AsyncSession, ids: Sequence[int]) -> dict[int, JobHealth]:
    if not ids:
        return {}
    rows = (await session.execute(STATUS, {"ids": list(ids)})).all()
    return {
        int(row.id): JobHealth(int(row.id), str(row.state), int(row.attempts), int(row.max_attempts))
        for row in rows
    }


async def retry_job(session: AsyncSession, job_id: int) -> bool:
    return bool(await session.scalar(RETRY, {"id": job_id}))


# Calls to core's job functions: enqueue a job, read a job's health, retry a dead-lettered job.
