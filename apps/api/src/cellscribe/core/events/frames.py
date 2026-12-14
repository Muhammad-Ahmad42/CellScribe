import json
from dataclasses import dataclass
from uuid import UUID

from cellscribe.core.events.cursor import Cursor
from cellscribe.core.events.registry import RESET


@dataclass(frozen=True)
class OutboxRow:
    cursor: Cursor
    user_id: UUID | None
    type: str
    resource_type: str
    resource_id: str
    version: int | None


HEARTBEAT = b": heartbeat\n\n"


def retry_frame(milliseconds: int) -> bytes:
    return f"retry: {milliseconds}\n\n".encode()


def _data(payload: dict[str, str | None]) -> str:
    return json.dumps(payload, separators=(",", ":"), ensure_ascii=True)


def event_frame(row: OutboxRow) -> bytes:
    payload = {
        "type": row.type,
        "resource_type": row.resource_type,
        "resource_id": row.resource_id,
        "version": None if row.version is None else str(row.version),
    }
    return f"id: {row.cursor.text()}\ndata: {_data(payload)}\n\n".encode()


def reset_frame() -> bytes:
    payload: dict[str, str | None] = {
        "type": RESET,
        "resource_type": None,
        "resource_id": None,
        "version": None,
    }
    return f"id:\ndata: {_data(payload)}\n\n".encode()


# Server-Sent Events framing: an id and one data line per LiveEvent, a reset that clears the ID, heartbeats.
