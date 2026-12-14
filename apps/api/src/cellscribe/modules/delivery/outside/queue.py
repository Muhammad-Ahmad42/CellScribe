from typing import Any
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.ids import uuid7
from cellscribe.modules.delivery import repository
from cellscribe.modules.delivery.outside import recipients
from cellscribe.modules.delivery.sending import outbound
from cellscribe.modules.delivery.sending.outbound import NewOutbound
from cellscribe.modules.delivery.sending.settle import settle_report

KIND = "outside_send"
TEMPLATE = "M6"


async def _row(session: AsyncSession, report: dict[str, Any], address: str, organisation: UUID) -> bool:
    held = await outbound.is_suppressed(session, address)
    list_id = report["recipient_list_id"]
    occurrence = f"pack:{report['id']}"
    state = "suppressed" if held else "queued"
    new = NewOutbound(
        uuid7(),
        organisation,
        TEMPLATE,
        address,
        str(report["title"]),
        occurrence,
        state,
        report["id"],
        list_id,
    )
    made = await outbound.insert(session, new)
    if made is None or held:
        return False
    await repository.enqueue(session, KIND, {"outbound_id": str(made)}, f"{KIND}:{made}")
    return True


async def queue_pack(session: AsyncSession, pack_id: UUID) -> int:
    found = await repository.get_report(session, pack_id)
    if found is None:
        return 0
    report = dict(found)
    pack = (report["structure"] or {}).get("pack", {})
    organisation = await outbound.organisation_id(session)
    made = 0
    for address in recipients.addresses_of(pack.get("recipients", [])):
        made += 1 if await _row(session, report, address, organisation) else 0
    await repository.audit(session, "outside.queued", f"delivery.report:{pack_id}", {"addresses": made})
    if made == 0:
        await settle_report(session, pack_id)
    return made


# Queueing an approved pack: one outbound row and one send job per address, suppressed addresses recorded.
