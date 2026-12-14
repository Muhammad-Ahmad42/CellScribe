import base64
import binascii
import json
from datetime import datetime
from uuid import UUID

from cellscribe.core.problems import VALIDATION, FieldError, ProblemError


def _refused() -> ProblemError:
    return ProblemError(VALIDATION, errors=[FieldError(pointer="/cursor", detail="is not valid")])


def encode(started_at: datetime, run_id: UUID) -> str:
    raw = json.dumps({"started_at": started_at.isoformat(), "id": str(run_id)}, separators=(",", ":"))
    return base64.urlsafe_b64encode(raw.encode()).decode().rstrip("=")


def decode(cursor: str | None) -> tuple[datetime, UUID] | None:
    if cursor is None:
        return None
    try:
        found = json.loads(base64.urlsafe_b64decode(cursor + "=" * (-len(cursor) % 4)))
        when, run_id = datetime.fromisoformat(str(found["started_at"])), UUID(str(found["id"]))
    except (binascii.Error, ValueError, KeyError, TypeError) as error:
        raise _refused() from error
    if when.tzinfo is None:
        raise _refused()
    return when, run_id


# The keyset cursor of listRuns: the last run's start time and ID, opaque to the client.
