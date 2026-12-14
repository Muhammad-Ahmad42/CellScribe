import re

from fastapi import Request

from cellscribe.core.problems import VALIDATION, FieldError, ProblemError

MAX_BODY_BYTES = 1024 * 1024
TOO_LARGE_DETAIL = "The request body is larger than 1 MiB."
_LENGTH = re.compile(r"[0-9]{1,20}")


def too_large() -> ProblemError:
    return ProblemError(VALIDATION, errors=[FieldError(pointer="/", detail=TOO_LARGE_DETAIL)])


def _declared_too_large(request: Request) -> bool:
    declared = request.headers.get("content-length")
    return declared is not None and _LENGTH.fullmatch(declared) is not None and int(declared) > MAX_BODY_BYTES


async def bounded_body(request: Request) -> bytes:
    if _declared_too_large(request):
        raise too_large()
    chunks: list[bytes] = []
    size = 0
    async for chunk in request.stream():
        size += len(chunk)
        if size > MAX_BODY_BYTES:
            raise too_large()
        chunks.append(chunk)
    body = b"".join(chunks)
    request._body = body
    return body


# The body an idempotent route fingerprints, read up to 1 MiB; a larger one is a 422 pointing at the root.
