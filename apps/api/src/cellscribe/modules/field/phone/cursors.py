import base64
import json
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from uuid import UUID

from cellscribe.core.problems import VALIDATION, FieldError, ProblemError

OVERLAP = timedelta(seconds=5)


@dataclass(frozen=True)
class PageCursor:
    due: datetime
    visit_id: UUID


def bad(pointer: str) -> ProblemError:
    return ProblemError(
        VALIDATION, errors=[FieldError(pointer=pointer, detail="is not a cursor this server made")]
    )


def pack(values: dict[str, str]) -> str:
    raw = json.dumps(values, separators=(",", ":")).encode()
    return base64.urlsafe_b64encode(raw).decode().rstrip("=")


def unpack(token: str, pointer: str) -> dict[str, str]:
    try:
        padded = token + "=" * (-len(token) % 4)
        found = json.loads(base64.urlsafe_b64decode(padded.encode()))
    except ValueError as error:
        raise bad(pointer) from error
    if not isinstance(found, dict) or not all(isinstance(value, str) for value in found.values()):
        raise bad(pointer)
    return {str(key): str(value) for key, value in found.items()}


def page_cursor(due: datetime, visit_id: UUID) -> str:
    return pack({"due": due.astimezone(UTC).isoformat(), "id": str(visit_id)})


def read_page_cursor(token: str) -> PageCursor:
    found = unpack(token, "/cursor")
    try:
        return PageCursor(datetime.fromisoformat(found["due"]), UUID(found["id"]))
    except (KeyError, ValueError) as error:
        raise bad("/cursor") from error


def sync_cursor(started: datetime) -> str:
    return pack({"after": started.astimezone(UTC).isoformat()})


def read_sync_cursor(token: str) -> datetime:
    found = unpack(token, "/since")
    try:
        return datetime.fromisoformat(found["after"]) - OVERLAP
    except (KeyError, ValueError) as error:
        raise bad("/since") from error


# The two opaque cursors the phone's download uses: the page position and the next download's start time.
