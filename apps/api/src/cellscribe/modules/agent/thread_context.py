import json
from dataclasses import dataclass
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.db.values import EMAIL_TYPES
from cellscribe.modules.agent.ports import Ports
from cellscribe.modules.agent.types import Inbound

PARENT = text(
    "SELECT p.message_id, p.classification FROM agent.agent_run c "
    "JOIN agent.agent_run p ON p.id = c.parent_run_id WHERE c.id = :id"
)


@dataclass(frozen=True)
class Earlier:
    message: Inbound
    offered: tuple[str, ...]


def offered_of(classification: object) -> tuple[str, ...]:
    if isinstance(classification, str):
        try:
            classification = json.loads(classification)
        except ValueError:
            return ()
    raw = classification.get("offered") if isinstance(classification, dict) else None
    if not isinstance(raw, list):
        return ()
    return tuple(each for each in raw if isinstance(each, str) and each in EMAIL_TYPES)


async def earlier_of(session: AsyncSession, ports: Ports, run_id: UUID) -> Earlier | None:
    found = (await session.execute(PARENT, {"id": run_id})).mappings().first()
    if found is None:
        return None
    message = await ports.inbox.read(session, found["message_id"])
    if message is None:
        return None
    return Earlier(message, offered_of(found["classification"]))


# What an answer's child run knows of its thread: the email that was asked about and the types offered.
