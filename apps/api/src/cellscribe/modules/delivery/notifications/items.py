from collections.abc import Mapping
from typing import Any, cast
from uuid import UUID

from sqlalchemy import CursorResult, text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.events.outbox import OutboxEvent, append_event
from cellscribe.core.events.registry import EventType
from cellscribe.core.ids import uuid7

INSERT = text(
    "INSERT INTO delivery.notification (id, workspace_id, user_id, kind, resource_type, resource_id, "
    "dedupe_key) VALUES (:id, core.current_workspace(), :user, :kind, :type, :resource, :dedupe) "
    "ON CONFLICT DO NOTHING"
)


async def write_items(
    session: AsyncSession, people: list[Mapping[str, Any]], kind: str, resource: tuple[str, str], dedupe: str
) -> int:
    made = 0
    for person in people:
        user = UUID(str(person["user_id"]))
        found = uuid7()
        values = {
            "id": found,
            "user": user,
            "kind": kind,
            "type": resource[0],
            "resource": resource[1],
            "dedupe": dedupe,
        }
        if cast(CursorResult[Any], await session.execute(INSERT, values)).rowcount != 1:
            continue
        made += 1
        await append_event(
            session, OutboxEvent(EventType.NOTIFICATION_CREATED, "notification", str(found), user_id=user)
        )
    return made


# O3 items: one notification per person with a dedupe key, written without reading them back.
