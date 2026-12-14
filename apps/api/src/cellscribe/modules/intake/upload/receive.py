import asyncio
import os
import re
import tempfile
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from dataclasses import dataclass
from pathlib import Path
from typing import BinaryIO

from fastapi import Request
from python_multipart.exceptions import FormParserError
from python_multipart.multipart import MultipartParser, parse_options_header

from cellscribe.modules.intake.upload import problems
from cellscribe.modules.intake.upload.collector import Collector, refused

WRAPPING_BYTES = 65_536
MAX_BOUNDARY_BYTES = 70
_LENGTH = re.compile(r"[0-9]{1,20}")


@dataclass(frozen=True)
class Received:
    path: Path
    sha256: bytes
    size: int
    name: str
    replaces: str | None


def request_cap() -> int:
    return problems.MAX_FILE_BYTES + WRAPPING_BYTES


def check_declared(request: Request) -> None:
    declared = request.headers.get("content-length")
    if declared is not None and _LENGTH.fullmatch(declared) and int(declared) > request_cap():
        raise problems.too_large()


def boundary_of(request: Request) -> bytes:
    kind, options = parse_options_header(request.headers.get("content-type"))
    boundary = options.get(b"boundary")
    if kind != b"multipart/form-data" or not boundary:
        raise refused("/file", "Send the file as multipart form data.")
    if len(boundary) > MAX_BOUNDARY_BYTES:
        raise refused("/file", "The upload could not be read.")
    return boundary


async def _read(request: Request, collector: Collector, handle: BinaryIO) -> None:
    total = 0
    try:
        parser = MultipartParser(boundary_of(request), collector.callbacks())
        async for chunk in request.stream():
            total += len(chunk)
            if total > request_cap():
                raise problems.too_large()
            parser.write(chunk)
            if collector.size > problems.MAX_FILE_BYTES:
                raise problems.too_large()
            await asyncio.to_thread(collector.drain, handle)
        parser.finalize()
    except FormParserError as error:
        raise refused("/file", "The upload could not be read.") from error
    await asyncio.to_thread(collector.drain, handle)


@asynccontextmanager
async def received_upload(request: Request) -> AsyncIterator[Received]:
    check_declared(request)
    descriptor, name = tempfile.mkstemp(prefix="cellscribe-upload-")
    path, collector = Path(name), Collector()
    try:
        with os.fdopen(descriptor, "wb") as handle:
            await _read(request, collector, handle)
        if not collector.file_closed:
            raise refused("/file", "Choose a file to upload.")
        replaces = collector.replaces.decode("utf-8", "replace").strip() or None
        yield Received(path, collector.digest.digest(), collector.size, collector.file_name, replaces)
    finally:
        await asyncio.to_thread(path.unlink, missing_ok=True)


# The streamed multipart read: capped as counted, written to a temporary file and hashed as it arrives.
