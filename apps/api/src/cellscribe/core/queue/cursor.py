import base64
import binascii
import json

from cellscribe.core.problems import VALIDATION, FieldError, ProblemError

MAX_RANK = 2
MAX_ID = 2**63 - 1


def encode_cursor(rank: int, job_id: int) -> str:
    raw = json.dumps({"rank": rank, "id": job_id}, separators=(",", ":")).encode()
    return base64.urlsafe_b64encode(raw).decode().rstrip("=")


def _refused() -> ProblemError:
    return ProblemError(VALIDATION, errors=[FieldError(pointer="/cursor", detail="is not valid")])


def decode_cursor(cursor: str | None) -> tuple[int, int] | None:
    if cursor is None:
        return None
    try:
        raw = base64.urlsafe_b64decode(cursor + "=" * (-len(cursor) % 4))
        found = json.loads(raw)
    except (binascii.Error, ValueError) as error:
        raise _refused() from error
    if not isinstance(found, dict) or set(found) != {"rank", "id"}:
        raise _refused()
    rank, job_id = found["rank"], found["id"]
    valid_rank = type(rank) is int and 0 <= rank <= MAX_RANK
    if not valid_rank or type(job_id) is not int or not 0 < job_id <= MAX_ID:
        raise _refused()
    return rank, job_id


# The jobs page cursor: an opaque keyset position (state rank, job ID), checked before any query.
