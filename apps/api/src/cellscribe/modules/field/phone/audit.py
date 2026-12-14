import json
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

AUDIT = text(
    "INSERT INTO audit.event (workspace_id, actor, action, target, detail) "
    "VALUES (core.current_workspace(), CAST(:actor AS text), :action, :target, CAST(:detail AS jsonb))"
)


async def audit(session: AsyncSession, actor: UUID, action: str, target: str, detail: dict[str, str]) -> None:
    values = {"actor": str(actor), "action": action, "target": target, "detail": json.dumps(detail)}
    await session.execute(AUDIT, values)


def visit_target(visit_id: UUID) -> str:
    return f"field.visit:{visit_id}"


# The phone calls' audit events: the engineer is the actor, and a visit's events name it as their target.
