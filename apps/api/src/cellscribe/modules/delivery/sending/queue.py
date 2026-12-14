from dataclasses import dataclass
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.ids import uuid7
from cellscribe.modules.delivery import repository
from cellscribe.modules.delivery.sending import outbound
from cellscribe.modules.delivery.sending.outbound import NewOutbound

SEND = "send"


@dataclass(frozen=True)
class EmailSpec:
    template: str
    address: str
    subject: str
    occurrence: str
    event: str | None = None
    ref: str | None = None
    report_id: UUID | None = None
    list_id: UUID | None = None
    invitation_id: UUID | None = None


def inside(address: str, domains: list[str]) -> bool:
    domain = address.rsplit("@", 1)[-1].lower()
    return bool(domains) and domain in {each.lower() for each in domains}


async def queue_email(session: AsyncSession, organisation: UUID, spec: EmailSpec) -> UUID | None:
    address = spec.address.strip().lower()
    held = await outbound.is_suppressed(session, address)
    new = NewOutbound(
        uuid7(),
        organisation,
        spec.template,
        address,
        spec.subject,
        spec.occurrence,
        "suppressed" if held else "queued",
        spec.report_id,
        spec.list_id,
        spec.invitation_id,
    )
    made = await outbound.insert(session, new)
    if made is None or held:
        return None
    payload = {"outbound_id": str(made), "event": spec.event or "", "ref": spec.ref or ""}
    await repository.enqueue(session, SEND, payload, f"{SEND}:{made}")
    return made


# Queueing one email: the row (one per address and occurrence, suppressed ones recorded) and its send job.
