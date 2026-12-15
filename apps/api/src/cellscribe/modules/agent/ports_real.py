from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.agent.ports import Ports
from cellscribe.modules.agent.types import Inbound
from cellscribe.modules.ai import service as ai
from cellscribe.modules.intake import service as intake
from cellscribe.modules.workflow import service as workflow

REPLY = "reply"


class IntakeInbox:
    async def read(self, session: AsyncSession, message_id: UUID) -> Inbound | None:
        found = await intake.read_message(session, message_id)
        if found is None:
            return None
        return Inbound(
            found.message_id,
            found.thread_id,
            found.from_addr,
            found.from_name,
            found.subject,
            found.body,
            found.received_at,
            found.gate,
            found.automatic,
            f"{found.in_reply_to} {found.references}",
        )


class AiPackets:
    async def store(self, session: AsyncSession, packet: ai.Packet, reply_id: UUID) -> UUID | None:
        return (await ai.store_packet(session, "reply", reply_id, packet)).id


class WorkflowApprovals:
    async def request(
        self, session: AsyncSession, reply_id: UUID, content_hash: str, subject_type: str = REPLY
    ) -> UUID:
        approval_id, _ = await workflow.request_approval(session, subject_type, reply_id, content_hash, None)
        return approval_id


def build_ports() -> Ports:
    return Ports(IntakeInbox(), AiPackets(), WorkflowApprovals())


# The real ports: intake's message read, ai's packet store and workflow's approval request.
