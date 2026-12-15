from collections.abc import Mapping
from datetime import UTC, datetime
from typing import Any
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.zones import zone_on
from cellscribe.modules.delivery.emails.approval_view import Frame, view
from cellscribe.modules.delivery.sending import approval_queue, outbound
from cellscribe.modules.workflow import service as workflow

WORKSPACE_NAME = text("SELECT core.current_workspace_name()")


async def approval_values(
    session: AsyncSession, workspace: UUID, web: str, row: Mapping[str, Any], reminder: bool
) -> dict[str, object]:
    address = str(row["address"]).lower()
    members = await outbound.members(session)
    user = next(
        (UUID(str(each["user_id"])) for each in members if str(each["email"]).lower() == address), None
    )
    ids = await approval_queue.items_of(session, UUID(str(row["id"])))
    items = [each for each in await workflow.waiting_for(session, ids) if user in each.recipients]
    if not items:
        raise LookupError("approval")
    zone = await zone_on(session, datetime.now(UTC).date())
    name = str(await session.scalar(WORKSPACE_NAME) or "Workspace")
    return view(items, Frame(str(workspace), name, web, zone, reminder))


# The values of one M8 row: the approvals still waiting for this person, in the workspace's zone.
