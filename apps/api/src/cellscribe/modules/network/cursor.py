import base64
import binascii
import json

from cellscribe.core.problems import VALIDATION, FieldError, ProblemError


def _refused() -> ProblemError:
    return ProblemError(VALIDATION, errors=[FieldError(pointer="/cursor", detail="is not valid")])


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


def next_cursor(offset: int, limit: int, found: int) -> str | None:
    return encode_row(offset + limit) if found > limit else None


# The opaque offset cursor of the network lists.
