import base64
import binascii
import json
from datetime import date

from cellscribe.core.problems import VALIDATION, FieldError, ProblemError
from cellscribe.modules.normalisation.day_repository import CellAfter


def _encode(body: dict[str, object]) -> str:
    raw = json.dumps(body, separators=(",", ":")).encode()
    return base64.urlsafe_b64encode(raw).decode().rstrip("=")


def _decode(cursor: str, keys: set[str]) -> dict[str, object]:
    try:
        found = json.loads(base64.urlsafe_b64decode(cursor + "=" * (-len(cursor) % 4)))
    except (binascii.Error, ValueError) as error:
        raise _refused() from error
    if not isinstance(found, dict) or set(found) != keys:
        raise _refused()
    return found


def _refused() -> ProblemError:
    return ProblemError(VALIDATION, errors=[FieldError(pointer="/cursor", detail="is not valid")])


def encode_day(day: date) -> str:
    return _encode({"day": day.isoformat()})


def decode_day(cursor: str | None) -> date | None:
    if cursor is None:
        return None
    try:
        return date.fromisoformat(str(_decode(cursor, {"day"})["day"]))
    except ValueError as error:
        raise _refused() from error


def encode_row(row: int) -> str:
    return _encode({"row": row})


def decode_row(cursor: str | None) -> int:
    if cursor is None:
        return 0
    found = _decode(cursor, {"row"})["row"]
    if not isinstance(found, int) or found < 0:
        raise _refused()
    return found


def encode_cell(missing: int, outage: int, name: str) -> str:
    return _encode({"m": missing, "o": outage, "cell": name})


def decode_cell(cursor: str | None) -> CellAfter | None:
    if cursor is None:
        return None
    found = _decode(cursor, {"m", "o", "cell"})
    missing, outage, name = found["m"], found["o"], found["cell"]
    if not isinstance(missing, int) or not isinstance(outage, int) or not isinstance(name, str):
        raise _refused()
    return CellAfter(missing, outage, name)


# The opaque keyset cursors of the day lists, a load's rejected rows and its cells with findings.
