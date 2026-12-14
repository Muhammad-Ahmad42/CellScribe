from datetime import date
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.ids import uuid7
from cellscribe.modules.delivery import repository
from cellscribe.modules.delivery.repository import NewReport

JOB = "compliance_pack"
FORMATS = ("pdf", "xlsx")


async def request_pack(
    session: AsyncSession, first: date, last: date, recipient_list_id: UUID | None, theme: str = "light"
) -> UUID:
    pack_id = uuid7()
    title = f"Compliance pack · {first.isoformat()} to {last.isoformat()}"
    new = NewReport(
        pack_id, "compliance_pack", title, first, last, {}, None, recipient_list_id, FORMATS, theme
    )
    await repository.insert_report(session, new)
    await repository.audit(session, "compliance_pack.requested", f"delivery.report:{pack_id}", {})
    await repository.enqueue(session, JOB, {"report_id": str(pack_id)}, f"{JOB}:{pack_id}")
    return pack_id


# Delivery's published surface for packs: the email agent asks for a pack and its build job is queued.
