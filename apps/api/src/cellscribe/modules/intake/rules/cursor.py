import base64
import binascii
import json
from datetime import datetime
from uuid import UUID

from cellscribe.core.problems import VALIDATION, FieldError, ProblemError


def encode_cursor(at: datetime, row_id: UUID) -> str:
    raw = json.dumps({"t": at.isoformat(), "id": str(row_id)}, separators=(",", ":")).encode()
    return base64.urlsafe_b64encode(raw).decode().rstrip("=")


def _refused() -> ProblemError:
    return ProblemError(VALIDATION, errors=[FieldError(pointer="/cursor", detail="is not valid")])


def decode_cursor(cursor: str | None) -> tuple[datetime, UUID] | None:
    if cursor is None:
        return None
    try:
        found = json.loads(base64.urlsafe_b64decode(cursor + "=" * (-len(cursor) % 4)))
        at = datetime.fromisoformat(found["t"])
        row_id = UUID(found["id"])
    except (binascii.Error, ValueError, KeyError, TypeError) as error:
        raise _refused() from error
    if at.tzinfo is None:
        raise _refused()
    return at, row_id


# The page cursor of the newest-first lists: an opaque keyset position (time, ID), checked before any query.
