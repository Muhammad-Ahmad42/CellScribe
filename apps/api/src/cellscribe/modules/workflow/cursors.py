import base64
import binascii
import json
from datetime import datetime
from uuid import UUID

from cellscribe.core.problems import VALIDATION, FieldError, ProblemError


def refused() -> ProblemError:
    return ProblemError(VALIDATION, errors=[FieldError(pointer="/cursor", detail="is not valid")])


def encode(at: datetime, item: UUID) -> str:
    raw = json.dumps({"at": at.isoformat(), "id": str(item)}, separators=(",", ":"))
    return base64.urlsafe_b64encode(raw.encode()).decode().rstrip("=")


def decode(cursor: str | None) -> tuple[datetime, UUID] | None:
    if cursor is None:
        return None
    try:
        found = json.loads(base64.urlsafe_b64decode(cursor + "=" * (-len(cursor) % 4)))
        at, item = datetime.fromisoformat(str(found["at"])), UUID(str(found["id"]))
    except (binascii.Error, ValueError, KeyError, TypeError) as error:
        raise refused() from error
    if at.tzinfo is None:
        raise refused()
    return at, item


# The keyset cursor of the approvals list: the last row's time and ID, opaque to the client.
