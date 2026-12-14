from collections.abc import Mapping
from uuid import UUID

from sqlalchemy import bindparam, text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.ext.asyncio import AsyncSession

WORKSPACE_EVENT = text(
    "INSERT INTO audit.event (workspace_id, actor, action, target, detail) VALUES "
    "(core.current_workspace(), coalesce(core.current_user_id()::text, 'system'), :action, :target, :detail)"
).bindparams(bindparam("detail", type_=JSONB()))
ORGANISATION_EVENT = text(
    "INSERT INTO audit.org_event (organisation_id, actor, action, target, detail) VALUES "
    "(:org, coalesce(core.current_user_id()::text, 'system'), :action, :target, :detail)"
).bindparams(bindparam("detail", type_=JSONB()))


async def workspace_event(
    session: AsyncSession, action: str, target: str, detail: Mapping[str, object]
) -> None:
    await session.execute(WORKSPACE_EVENT, {"action": action, "target": target, "detail": dict(detail)})


async def organisation_event(
    session: AsyncSession, organisation_id: UUID, action: str, target: str, detail: Mapping[str, object]
) -> None:
    values = {"org": organisation_id, "action": action, "target": target, "detail": dict(detail)}
    await session.execute(ORGANISATION_EVENT, values)


# The two audit writers the platform parts share: the workspace chain and the organisation chain.
