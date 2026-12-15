from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.agent.ports import Ports
from cellscribe.modules.agent.release import is_inside
from cellscribe.modules.agent.types import Settings
from cellscribe.modules.intake import service as intake


async def hand_attachments(
    session: AsyncSession, ports: Ports, message_id: UUID, settings: Settings
) -> tuple[UUID, ...]:
    inbound = await ports.inbox.read(session, message_id)
    if inbound is None or inbound.gate != "pass" or not is_inside(inbound.from_addr, settings):
        return ()
    loads = await intake.start_mailed_loads(session, message_id)
    return loads.started


# Hands an inside, authenticated sender's clean KPI attachments to intake's load when a run starts.
