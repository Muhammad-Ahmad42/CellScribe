from collections.abc import Mapping, Sequence
from dataclasses import dataclass
from typing import Any, cast
from uuid import UUID

from sqlalchemy import bindparam, text
from sqlalchemy.dialects.postgresql import ARRAY, JSONB
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.types import Text

CLAIM = text(
    "SELECT id, kind, payload, workspace_id, lock_token FROM core.claim_job(:kinds, :worker)"
).bindparams(bindparam("kinds", type_=ARRAY(Text())))
HEARTBEAT = text("SELECT core.heartbeat_job(:id, :worker, :token)")
FINISH = text("SELECT core.finish_job(:id, :worker, :token, :ok, :error)")
SET_STEP = text("SELECT core.set_job_step(:id, :worker, :token, :step)")
RELEASE = text("SELECT core.release_job(:id, :worker, :token)")
DEFER = text("SELECT core.defer_job(:id, :worker, :token, :seconds)")
ENQUEUE = text("SELECT core.enqueue_job(:kind, :payload, :dedupe, NULL)").bindparams(
    bindparam("payload", type_=JSONB())
)
ENQUEUE_PLATFORM = text("SELECT core.enqueue_platform_job(:kind, :payload, :dedupe, NULL)").bindparams(
    bindparam("payload", type_=JSONB())
)


@dataclass(frozen=True)
class ClaimedJob:
    id: int
    kind: str
    payload: Mapping[str, object]
    workspace_id: UUID | None
    lock_token: UUID


@dataclass(frozen=True)
class Lock:
    id: int
    worker: str
    token: UUID

    def params(self) -> dict[str, object]:
        return {"id": self.id, "worker": self.worker, "token": self.token}


async def claim(session: AsyncSession, kinds: Sequence[str], worker: str) -> ClaimedJob | None:
    row = (await session.execute(CLAIM, {"kinds": list(kinds), "worker": worker})).first()
    if row is None:
        return None
    payload = cast(dict[str, Any], row.payload) if isinstance(row.payload, dict) else {}
    return ClaimedJob(int(row.id), str(row.kind), payload, row.workspace_id, row.lock_token)


async def heartbeat(session: AsyncSession, lock: Lock) -> bool:
    return bool(await session.scalar(HEARTBEAT, lock.params()))


async def finish(session: AsyncSession, lock: Lock, *, ok: bool, error: str | None) -> bool:
    return bool(await session.scalar(FINISH, {**lock.params(), "ok": ok, "error": error}))


async def set_step(session: AsyncSession, lock: Lock, step: str | None) -> bool:
    return bool(await session.scalar(SET_STEP, {**lock.params(), "step": step}))


async def release(session: AsyncSession, lock: Lock) -> bool:
    return bool(await session.scalar(RELEASE, lock.params()))


async def defer(session: AsyncSession, lock: Lock, seconds: int) -> bool:
    return bool(await session.scalar(DEFER, {**lock.params(), "seconds": seconds}))


async def enqueue(
    session: AsyncSession, kind: str, payload: Mapping[str, object], dedupe_key: str | None
) -> int:
    found = await session.scalar(ENQUEUE, {"kind": kind, "payload": dict(payload), "dedupe": dedupe_key})
    return int(found)


async def enqueue_platform(
    session: AsyncSession, kind: str, payload: Mapping[str, object], dedupe_key: str | None
) -> int:
    values = {"kind": kind, "payload": dict(payload), "dedupe": dedupe_key}
    return int(await session.scalar(ENQUEUE_PLATFORM, values))


# Calls to the job functions of the database: claim, heartbeat, step, finish, release, defer and enqueue.
