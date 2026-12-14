from collections.abc import Iterable

from starlette.requests import Request
from starlette.types import Message

BOUNDARY = "cs-test-boundary"
CONTENT_TYPE = f"multipart/form-data; boundary={BOUNDARY}"


def part(name: str, data: bytes, filename: str | None = None) -> bytes:
    disposition = f'form-data; name="{name}"' + (f'; filename="{filename}"' if filename is not None else "")
    head = f"--{BOUNDARY}\r\nContent-Disposition: {disposition}\r\n\r\n".encode()
    return head + data + b"\r\n"


def body_of(*parts: bytes) -> bytes:
    return b"".join(parts) + f"--{BOUNDARY}--\r\n".encode()


def file_body(data: bytes, filename: str = "KPI_18Nov.csv", replaces: str | None = None) -> bytes:
    extra = [] if replaces is None else [part("replaces_load_id", replaces.encode())]
    return body_of(part("file", data, filename), *extra)


class Counting:
    def __init__(self, chunks: Iterable[bytes]) -> None:
        self.chunks = iter(chunks)
        self.taken = 0

    async def __call__(self) -> Message:
        piece = next(self.chunks, None)
        if piece is None:
            return {"type": "http.request", "body": b"", "more_body": False}
        self.taken += 1
        return {"type": "http.request", "body": piece, "more_body": True}


def request_of(
    chunks: Iterable[bytes], content_type: str = CONTENT_TYPE, length: int | None = None
) -> tuple[Request, Counting]:
    headers = [(b"content-type", content_type.encode())]
    if length is not None:
        headers.append((b"content-length", str(length).encode()))
    scope = {"type": "http", "method": "POST", "path": "/", "headers": headers, "query_string": b""}
    receive = Counting(chunks)
    return Request(scope, receive), receive


def pieces(data: bytes, size: int) -> list[bytes]:
    return [data[start : start + size] for start in range(0, len(data), size)]


# Hand-made multipart bodies and a request that serves them in chunks and counts how many were read.
