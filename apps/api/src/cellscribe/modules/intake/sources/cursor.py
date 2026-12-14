import base64
import binascii
import json
from dataclasses import dataclass
from datetime import datetime
from uuid import UUID

from cellscribe.core.problems import VALIDATION, FieldError, ProblemError

KEYS = {"rank", "at", "id"}


@dataclass(frozen=True)
class Position:
    rank: int
    created_at: datetime
    id: UUID


def encode_position(position: Position) -> str:
    body = {"rank": position.rank, "at": position.created_at.isoformat(), "id": str(position.id)}
    return base64.urlsafe_b64encode(json.dumps(body, separators=(",", ":")).encode()).decode().rstrip("=")


def _refused() -> ProblemError:
    return ProblemError(VALIDATION, errors=[FieldError(pointer="/cursor", detail="is not valid")])


def decode_position(cursor: str | None) -> Position | None:
    if cursor is None:
        return None
    try:
        found = json.loads(base64.urlsafe_b64decode(cursor + "=" * (-len(cursor) % 4)))
        if not isinstance(found, dict) or set(found) != KEYS or found["rank"] not in (0, 1):
            raise _refused()
        moment = datetime.fromisoformat(found["at"])
        if moment.tzinfo is None:
            raise _refused()
        return Position(int(found["rank"]), moment, UUID(found["id"]))
    except (binascii.Error, ValueError, TypeError) as error:
        raise _refused() from error


# The opaque keyset cursor of the sources and mailboxes lists: kind rank, creation time and ID.
