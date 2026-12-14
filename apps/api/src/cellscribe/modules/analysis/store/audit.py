import json
from collections.abc import Mapping
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

AUDIT = text(
    "INSERT INTO audit.event (workspace_id, actor, action, target, detail) "
    "VALUES (core.current_workspace(), COALESCE(core.current_user_id()::text, 'system'), :action, :target, "
    "CAST(:detail AS jsonb))"
)


async def audit_run(session: AsyncSession, action: str, run_id: UUID, detail: Mapping[str, object]) -> None:
    values = {"action": action, "target": f"analysis.run:{run_id}", "detail": json.dumps(detail)}
    await session.execute(AUDIT, values)


# One append-only audit event on a run, written late in the caller's transaction by the user or the system.
