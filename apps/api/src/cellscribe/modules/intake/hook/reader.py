from collections.abc import AsyncIterator

from fastapi import Request

from cellscribe.core.problems import ProblemError
from cellscribe.modules.intake.hook.parse import MAX_HEADER_BLOCK, header_block_size
from cellscribe.modules.intake.hook.problems import MESSAGE_TOO_LARGE

MAX_BODY = 26214400
CHUNK = 65536
TOO_LARGE = "Larger than the 25 MiB limit."


def refuse_declared(request: Request) -> None:
    declared = request.headers.get("content-length", "")
    if declared.isascii() and declared.isdigit() and int(declared) > MAX_BODY:
        raise ProblemError(MESSAGE_TOO_LARGE, TOO_LARGE)


async def read_body(request: Request) -> bytes:
    refuse_declared(request)
    received = bytearray()
    async for chunk in request.stream():
        received.extend(chunk)
        if len(received) > MAX_BODY:
            raise ProblemError(MESSAGE_TOO_LARGE, TOO_LARGE)
    body = bytes(received)
    if header_block_size(body) > MAX_HEADER_BLOCK:
        raise ProblemError(MESSAGE_TOO_LARGE, "The header block is larger than 64 KiB.")
    return body


async def pieces(body: bytes) -> AsyncIterator[bytes]:
    for start in range(0, len(body), CHUNK):
        yield body[start : start + CHUNK]


# Reads the raw message with both size caps: the declared length first, then the bytes counted as they arrive.
