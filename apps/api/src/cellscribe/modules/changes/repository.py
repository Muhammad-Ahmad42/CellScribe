from collections.abc import Mapping
from datetime import datetime

from sqlalchemy import bindparam, text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.events.progress import job_progress
from cellscribe.modules.workflow.service import (
    NewChange,
    change_counts,
    change_page,
    get_change,
    insert_change,
)

SCHEDULE = text("SELECT core.enqueue_job(:kind, :payload, :dedupe, :after)").bindparams(
    bindparam("payload", type_=JSONB())
)

insert = insert_change
get = get_change
page = change_page
counts = change_counts


async def schedule(
    session: AsyncSession, kind: str, payload: Mapping[str, object], dedupe: str, after: datetime | None
) -> int:
    values = {"kind": kind, "payload": dict(payload), "dedupe": dedupe, "after": after}
    job = int(await session.scalar(SCHEDULE, values))
    await job_progress(session, job)
    return job


__all__ = ["NewChange", "counts", "get", "insert", "page", "schedule"]


# The changes module's handle on workflow's change writes, plus the job it queues.
