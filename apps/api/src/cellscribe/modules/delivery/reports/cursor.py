import base64
import binascii
import json
from datetime import datetime
from uuid import UUID

from cellscribe.core.problems import VALIDATION, FieldError, ProblemError


def _refused() -> ProblemError:
    return ProblemError(VALIDATION, errors=[FieldError(pointer="/cursor", detail="is not valid")])


def encode(created_at: datetime, report_id: UUID) -> str:
    raw = json.dumps({"at": created_at.isoformat(), "id": str(report_id)}, separators=(",", ":"))
    return base64.urlsafe_b64encode(raw.encode()).decode().rstrip("=")


def decode(cursor: str | None) -> tuple[datetime, UUID] | None:
    if cursor is None:
        return None
    try:
        found = json.loads(base64.urlsafe_b64decode(cursor + "=" * (-len(cursor) % 4)))
        when, report_id = datetime.fromisoformat(str(found["at"])), UUID(str(found["id"]))
    except (binascii.Error, ValueError, KeyError, TypeError) as error:
        raise _refused() from error
    if when.tzinfo is None:
        raise _refused()
    return when, report_id


def encode_row(row: int) -> str:
    return base64.urlsafe_b64encode(json.dumps({"row": row}).encode()).decode().rstrip("=")


def decode_row(cursor: str | None) -> int:
    if cursor is None:
        return 0
    try:
        found = json.loads(base64.urlsafe_b64decode(cursor + "=" * (-len(cursor) % 4)))
        row = int(found["row"])
    except (binascii.Error, ValueError, KeyError, TypeError) as error:
        raise _refused() from error
    if row < 0:
        raise _refused()
    return row


# The opaque cursors of delivery's reads: the last report's time and ID, and a sheet's next row.
