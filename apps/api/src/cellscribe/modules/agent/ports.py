from dataclasses import dataclass
from typing import Protocol
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.agent.types import Inbound
from cellscribe.modules.ai.service import Packet

AGENT_SERVICE = "agent"


class InboxPort(Protocol):
    async def read(self, session: AsyncSession, message_id: UUID) -> Inbound | None: ...


class PacketPort(Protocol):
    async def store(self, session: AsyncSession, packet: Packet, reply_id: UUID) -> UUID | None: ...


class ApprovalPort(Protocol):
    async def request(
        self, session: AsyncSession, reply_id: UUID, content_hash: str, subject_type: str = "reply"
    ) -> UUID: ...


@dataclass(frozen=True)
class Ports:
    inbox: InboxPort
    packets: PacketPort
    approvals: ApprovalPort


class PortsMissingError(RuntimeError):
    pass


# What the agent needs from intake, ai and workflow, each a published service call the worker wires in.
