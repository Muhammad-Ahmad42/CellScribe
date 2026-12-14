import json
from collections.abc import Mapping
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.workflow.service import (
    NewVerification,
    Running,
    accept_verification,
    change_target,
    get_verification,
    insert_verification,
    running_verifications,
    verification_history,
)

AUDIT = text(
    "INSERT INTO audit.event (workspace_id, actor, action, target, detail) VALUES (core.current_workspace(), "
    "COALESCE(core.current_user_id()::text, 'system'), :action, :target, CAST(:detail AS jsonb))"
)

accept = accept_verification
get = get_verification
history = verification_history
insert = insert_verification
running = running_verifications
target_of = change_target


async def audit(session: AsyncSession, action: str, change_id: UUID, detail: Mapping[str, object]) -> None:
    await session.execute(
        AUDIT, {"action": action, "target": target_of(change_id), "detail": json.dumps(dict(detail))}
    )


__all__ = [
    "NewVerification",
    "Running",
    "accept",
    "audit",
    "get",
    "history",
    "insert",
    "running",
    "target_of",
]


# The changes module's handle on workflow's verification writes, and the audit events of changes.
