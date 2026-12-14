import re
from dataclasses import dataclass
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.events.registry import EventType, rule_for

RESOURCE_ID = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$")
APPEND = text(
    "INSERT INTO core.event_outbox (workspace_id, user_id, type, resource_type, resource_id, version) "
    "VALUES (core.current_workspace(), :user_id, :type, :resource_type, :resource_id, :version)"
)


@dataclass(frozen=True)
class OutboxEvent:
    type: EventType
    resource_type: str
    resource_id: str
    version: int | None = None
    user_id: UUID | None = None


def checked(event: OutboxEvent) -> OutboxEvent:
    rule = rule_for(event.type)
    if event.resource_type not in rule.resource_types:
        raise ValueError(f"{event.type} does not name a {event.resource_type}")
    if not RESOURCE_ID.fullmatch(event.resource_id):
        raise ValueError("a resource ID is a short code, never content")
    if (rule.channel == "user") != (event.user_id is not None):
        raise ValueError(f"{event.type} goes on the {rule.channel} channel")
    if event.version is not None and event.version < 0:
        raise ValueError("a version is never negative")
    return event


async def append_event(session: AsyncSession, event: OutboxEvent) -> None:
    found = checked(event)
    values = {
        "user_id": found.user_id,
        "type": found.type.value,
        "resource_type": found.resource_type,
        "resource_id": found.resource_id,
        "version": found.version,
    }
    await session.execute(APPEND, values)


# The one outbox writer: an event row in the caller's transaction, under its workspace, with no content.
