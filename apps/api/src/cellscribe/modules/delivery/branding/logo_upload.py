import hashlib
import re
from collections.abc import AsyncGenerator, AsyncIterator
from dataclasses import dataclass

from fastapi import Request
from starlette.datastructures import UploadFile
from starlette.formparsers import MultiPartParser

from cellscribe.core.problems import UNAVAILABLE, VALIDATION, FieldError, ProblemError, ProblemType
from cellscribe.integrations.scanner.verdicts import Scanner

MAX_LOGO_BYTES = 2_000_000
WRAPPING_BYTES = 65_536
TOO_LARGE = ProblemType("/problems/file-too-large", "Too large", 413)
LARGE_DETAIL = "Larger than the 2 MB limit."
FILE_NAME = re.compile(r"[^\w .()-]")
_LENGTH = re.compile(r"[0-9]{1,20}")


@dataclass(frozen=True)
class Received:
    name: str
    data: bytes
    sha256: bytes


def too_large() -> ProblemError:
    return ProblemError(TOO_LARGE, LARGE_DETAIL, [FieldError(pointer="/logo", detail=LARGE_DETAIL)])


def missing() -> ProblemError:
    return ProblemError(VALIDATION, errors=[FieldError(pointer="/logo", detail="Choose an image to upload.")])


async def capped(request: Request) -> AsyncGenerator[bytes, None]:
    total = 0
    async for chunk in request.stream():
        total += len(chunk)
        if total > MAX_LOGO_BYTES + WRAPPING_BYTES:
            raise too_large()
        yield chunk


def declared_too_large(request: Request) -> bool:
    declared = request.headers.get("content-length")
    return bool(declared and _LENGTH.fullmatch(declared) and int(declared) > MAX_LOGO_BYTES + WRAPPING_BYTES)


def clean_name(raw: str | None) -> str:
    stem = FILE_NAME.sub("", (raw or "logo").rsplit("/", 1)[-1].rsplit("\\", 1)[-1]).strip(" .")
    return stem[:120] or "logo"


async def receive_logo(request: Request) -> Received:
    if declared_too_large(request):
        raise too_large()
    form = await MultiPartParser(request.headers, capped(request), max_files=1, max_fields=1).parse()
    part = form.get("logo")
    if not isinstance(part, UploadFile):
        raise missing()
    data = await part.read(MAX_LOGO_BYTES + 1)
    if len(data) > MAX_LOGO_BYTES:
        raise too_large()
    if not data:
        raise missing()
    return Received(clean_name(part.filename), data, hashlib.sha256(data).digest())


async def one_chunk(data: bytes) -> AsyncIterator[bytes]:
    yield data


async def require_clean(scanner: Scanner, data: bytes) -> None:
    verdict = await scanner.scan(one_chunk(data))
    if verdict.verdict == "not_checked":
        raise ProblemError(UNAVAILABLE, headers={"Retry-After": "30"})
    if verdict.verdict == "infected":
        detail = "The file was refused."
        raise ProblemError(VALIDATION, detail, [FieldError(pointer="/logo", detail=detail)])


# Reads the logo part within 2,000,000 bytes, names it safely and scans it; scanner down is a 503.
