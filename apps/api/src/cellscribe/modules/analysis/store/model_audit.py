import json

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

AUDIT = text(
    "INSERT INTO audit.event (workspace_id, actor, action, target, detail) "
    "VALUES (core.current_workspace(), 'system', 'model.cause_retrained', 'analysis.cause_model', "
    "CAST(:detail AS jsonb))"
)


async def retrained(session: AsyncSession, labels: int, causes: int) -> None:
    await session.execute(AUDIT, {"detail": json.dumps({"labels": labels, "causes": causes})})


# One audit event when the cause model is retrained: how many decisions and causes it holds.
