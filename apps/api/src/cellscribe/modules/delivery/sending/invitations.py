from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.ids import uuid7
from cellscribe.modules.delivery.sending.queue import EmailSpec, queue_email


async def queue_invitation(
    session: AsyncSession, organisation: UUID, invitation_id: UUID, address: str
) -> UUID | None:
    occurrence = f"invite:{uuid7()}"
    spec = EmailSpec("M1", address, "", occurrence, None, str(invitation_id), invitation_id=invitation_id)
    return await queue_email(session, organisation, spec)


# Queueing M1 for a member invitation inside its own workspace's transaction; each call is a new send.
