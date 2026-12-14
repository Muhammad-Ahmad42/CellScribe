import base64
import binascii
import json

from cellscribe.core.problems import VALIDATION, FieldError, ProblemError

MAX_CURSOR_CHARS = 512


def encode_cursor(*parts: str | int) -> str:
    return (
        base64.urlsafe_b64encode(json.dumps(list(parts), separators=(",", ":")).encode()).decode().rstrip("=")
    )


def _refused() -> ProblemError:
    return ProblemError(VALIDATION, errors=[FieldError(pointer="/cursor", detail="is not valid")])


def decode_cursor(cursor: str | None, shape: tuple[type, ...]) -> list[str | int] | None:
    if cursor is None:
        return None
    if len(cursor) > MAX_CURSOR_CHARS:
        raise _refused()
    try:
        found = json.loads(base64.urlsafe_b64decode(cursor + "=" * (-len(cursor) % 4)))
    except (binascii.Error, ValueError) as error:
        raise _refused() from error
    if not isinstance(found, list) or len(found) != len(shape):
        raise _refused()
    for part, kind in zip(found, shape, strict=True):
        if type(part) is not kind:
            raise _refused()
    return found


# The opaque keyset cursor of the settings lists: a short JSON list of the last row's sort key.
