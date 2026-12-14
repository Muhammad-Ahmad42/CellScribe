import base64
import binascii
import json

from cellscribe.core.problems import VALIDATION, FieldError, ProblemError

LARGEST = 2**31 - 1


def encode(body: dict[str, object]) -> str:
    raw = json.dumps(body, separators=(",", ":")).encode()
    return base64.urlsafe_b64encode(raw).decode().rstrip("=")


def refused() -> ProblemError:
    return ProblemError(VALIDATION, errors=[FieldError(pointer="/cursor", detail="is not valid")])


def decode(cursor: str | None, keys: set[str]) -> dict[str, object] | None:
    if cursor is None:
        return None
    try:
        found = json.loads(base64.urlsafe_b64decode(cursor + "=" * (-len(cursor) % 4)))
    except (binascii.Error, ValueError) as error:
        raise refused() from error
    if not isinstance(found, dict) or set(found) != keys:
        raise refused()
    return found


def whole(found: dict[str, object], key: str) -> int:
    value = found[key]
    if isinstance(value, bool) or not isinstance(value, int) or not 0 <= value <= LARGEST:
        raise refused()
    return value


def text_of(found: dict[str, object], key: str) -> str:
    value = found[key]
    if not isinstance(value, str):
        raise refused()
    return value


# The opaque keyset cursors of the results lists: encoding, decoding and the typed reads of their keys.
