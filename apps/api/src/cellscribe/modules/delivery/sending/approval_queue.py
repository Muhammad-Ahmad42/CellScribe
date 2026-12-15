from uuid import UUID

from sqlalchemy import bindparam, text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.ids import uuid7
from cellscribe.modules.delivery.sending import outbound
from cellscribe.modules.delivery.sending.outbound import NewOutbound

TEMPLATE = "M8"
WINDOW_MINUTES = 5
OPEN_WINDOW = text(
    "SELECT id FROM delivery.outbound WHERE workspace_id = core.current_workspace() AND template = 'M8' "
    "AND address = :address AND state = 'queued' AND split_part(occurrence, ':', 1) = :kind "
    "ORDER BY queued_at LIMIT 1 FOR UPDATE"
)
ADD_ITEM = text(
    "INSERT INTO delivery.outbound_item (workspace_id, outbound_id, approval_id) "
    "VALUES (core.current_workspace(), :outbound, :approval) ON CONFLICT DO NOTHING"
)
SEND_LATER = text(
    "SELECT core.enqueue_job('send', :payload, :dedupe, now() + make_interval(mins => :minutes))"
).bindparams(bindparam("payload", type_=JSONB()))
FIRST_ADDRESSES = text(
    "SELECT DISTINCT o.address FROM delivery.outbound_item i JOIN delivery.outbound o "
    "ON o.workspace_id = i.workspace_id AND o.id = i.outbound_id "
    "WHERE i.workspace_id = core.current_workspace() AND i.approval_id = :approval AND o.template = 'M8' "
    "AND split_part(o.occurrence, ':', 1) = 'approval' AND o.state IN ('queued', 'sending', 'sent')"
)
ITEMS = text(
    "SELECT approval_id FROM delivery.outbound_item WHERE workspace_id = core.current_workspace() "
    "AND outbound_id = :outbound ORDER BY created_at, approval_id"
)


async def first_addresses(session: AsyncSession, approval_id: UUID) -> set[str]:
    rows = await session.execute(FIRST_ADDRESSES, {"approval": approval_id})
    return {str(each[0]).lower() for each in rows.all()}


async def items_of(session: AsyncSession, outbound_id: UUID) -> list[UUID]:
    return [UUID(str(each[0])) for each in (await session.execute(ITEMS, {"outbound": outbound_id})).all()]


async def queue_request(
    session: AsyncSession, organisation: UUID, address: str, approval_id: UUID, reminder: bool
) -> UUID | None:
    kind = "reminder" if reminder else "approval"
    address = address.strip().lower()
    found = await session.scalar(OPEN_WINDOW, {"address": address, "kind": kind})
    if found is not None:
        await session.execute(ADD_ITEM, {"outbound": found, "approval": approval_id})
        return UUID(str(found))
    held = await outbound.is_suppressed(session, address)
    new = NewOutbound(
        uuid7(),
        organisation,
        TEMPLATE,
        address,
        "",
        f"{kind}:{approval_id}",
        "suppressed" if held else "queued",
    )
    made = await outbound.insert(session, new)
    if made is None:
        return None
    await session.execute(ADD_ITEM, {"outbound": made, "approval": approval_id})
    if held:
        return None
    payload = {"outbound_id": str(made), "event": "reminder" if reminder else "", "ref": ""}
    await session.execute(
        SEND_LATER,
        {"payload": payload, "dedupe": f"send:{made}", "minutes": WINDOW_MINUTES},
    )
    return made


# M8's window: the person's open row gathers items for five minutes, then one send goes out.
