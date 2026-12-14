from uuid import UUID

from sqlalchemy import bindparam, text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.ext.asyncio import AsyncSession

AUDIT = text(
    "INSERT INTO audit.event (workspace_id, actor, action, target, detail) "
    "VALUES (core.current_workspace(), :actor, :action, :target, :detail)"
).bindparams(bindparam("detail", type_=JSONB()))

PERSON = text(
    "INSERT INTO audit.event (workspace_id, actor, action, target, detail) "
    "VALUES (core.current_workspace(), core.current_user_id()::text, :action, :target, :detail)"
).bindparams(bindparam("detail", type_=JSONB()))


async def record(
    session: AsyncSession, run_id: UUID, action: str, target: str, detail: dict[str, object]
) -> None:
    values = {"actor": f"agent:{run_id}", "action": action, "target": target, "detail": detail}
    await session.execute(AUDIT, values)


async def record_person(session: AsyncSession, action: str, target: str, detail: dict[str, object]) -> None:
    values = {"action": action, "target": target, "detail": detail}
    await session.execute(PERSON, values)


# Audit events: as the agent run from a job, or as the signed-in person from a route.
