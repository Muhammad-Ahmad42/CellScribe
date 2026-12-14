import base64
import binascii
import json
from collections.abc import Mapping
from uuid import UUID

from cellscribe.core.problems import VALIDATION, FieldError, ProblemError


def refused() -> ProblemError:
    return ProblemError(VALIDATION, errors=[FieldError(pointer="/cursor", detail="is not valid")])


def encode(values: Mapping[str, str]) -> str:
    raw = json.dumps(dict(values), separators=(",", ":")).encode()
    return base64.urlsafe_b64encode(raw).decode().rstrip("=")


def decode(cursor: str | None, keys: frozenset[str]) -> dict[str, str] | None:
    if cursor is None:
        return None
    try:
        found = json.loads(base64.urlsafe_b64decode(cursor + "=" * (-len(cursor) % 4)))
    except (binascii.Error, ValueError) as error:
        raise refused() from error
    if (
        not isinstance(found, dict)
        or set(found) != keys
        or not all(isinstance(v, str) for v in found.values())
    ):
        raise refused()
    return {str(key): str(value) for key, value in found.items()}


def uuid_cursor(cursor: str | None) -> UUID | None:
    if cursor is None:
        return None
    try:
        return UUID(cursor)
    except ValueError as error:
        raise refused() from error


# Opaque keyset cursors: a base64 JSON of fixed string keys, or a plain UUID, refused as 422 on /cursor.
