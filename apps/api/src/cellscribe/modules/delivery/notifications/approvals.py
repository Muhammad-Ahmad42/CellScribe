from collections.abc import Mapping
from typing import Any
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.delivery.notifications import items
from cellscribe.modules.delivery.sending import approval_queue, outbound
from cellscribe.modules.workflow import service as workflow

PREFERENCE = "approval_requested"


async def _people(session: AsyncSession, waiting: workflow.Waiting) -> list[Mapping[str, Any]]:
    members = {UUID(str(each["user_id"])): each for each in await outbound.members(session)}
    return [members[user] for user in sorted(waiting.recipients) if user in members]


async def notify_approval(session: AsyncSession, payload: Mapping[str, object]) -> str | None:
    approval_id = UUID(str(payload["approval_id"]))
    reminder = payload.get("event") == "reminder"
    found = await workflow.waiting_for(session, [approval_id])
    if not found:
        return None
    people = await _people(session, found[0])
    if not reminder:
        await items.write_items(
            session, people, PREFERENCE, ("approval", str(approval_id)), f"approval:{approval_id}"
        )
    first = await approval_queue.first_addresses(session, approval_id) if reminder else set()
    organisation = await outbound.organisation_id(session)
    for person in people:
        address = str(person["email"]).lower()
        if reminder and address not in first:
            continue
        if not await outbound.email_enabled(session, UUID(str(person["user_id"])), PREFERENCE):
            continue
        await approval_queue.queue_request(session, organisation, address, approval_id, reminder)
    return f"approval:{approval_id}"


# The notify step for an approval: the O3 item for each approver, and M8 or its reminder by preference.
