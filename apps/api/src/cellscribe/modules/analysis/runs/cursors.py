import base64
import binascii
import json
from datetime import date, datetime
from uuid import UUID

from cellscribe.core.problems import VALIDATION, FieldError, ProblemError


def _refused() -> ProblemError:
    return ProblemError(VALIDATION, errors=[FieldError(pointer="/cursor", detail="is not valid")])


def encode(started_at: datetime, day: date, run_id: UUID) -> str:
    found = {"started_at": started_at.isoformat(), "day": day.isoformat(), "id": str(run_id)}
    raw = json.dumps(found, separators=(",", ":"))
    return base64.urlsafe_b64encode(raw.encode()).decode().rstrip("=")


def decode(cursor: str | None) -> tuple[datetime, date, UUID] | None:
    if cursor is None:
        return None
    try:
        found = json.loads(base64.urlsafe_b64decode(cursor + "=" * (-len(cursor) % 4)))
        when, run_id = datetime.fromisoformat(str(found["started_at"])), UUID(str(found["id"]))
        day = date.fromisoformat(str(found["day"]))
    except (binascii.Error, ValueError, KeyError, TypeError) as error:
        raise _refused() from error
    if when.tzinfo is None:
        raise _refused()
    return when, day, run_id


# The keyset cursor of listRuns: the last run's start time, day and ID, opaque to the client.
