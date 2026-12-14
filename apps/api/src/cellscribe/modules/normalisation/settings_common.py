import json
from collections.abc import Mapping

from sqlalchemy import bindparam, text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.ext.asyncio import AsyncSession

AUDIT = text(
    "INSERT INTO audit.event (workspace_id, actor, action, target, detail) "
    "VALUES (core.current_workspace(), COALESCE(core.current_user_id()::text, 'system'), :action, :target, "
    "CAST(:detail AS jsonb))"
)
ENQUEUE = text("SELECT core.enqueue_job(:kind, :payload, :dedupe, NULL)").bindparams(
    bindparam("payload", type_=JSONB())
)


async def audit(session: AsyncSession, action: str, target: str, detail: Mapping[str, object]) -> None:
    await session.execute(AUDIT, {"action": action, "target": target, "detail": json.dumps(detail)})


async def enqueue(session: AsyncSession, kind: str, payload: Mapping[str, object], dedupe: str) -> int:
    return int(await session.scalar(ENQUEUE, {"kind": kind, "payload": dict(payload), "dedupe": dedupe}))


# Writes every settings flow shares: an append-only audit event and a job row in the caller's transaction.
