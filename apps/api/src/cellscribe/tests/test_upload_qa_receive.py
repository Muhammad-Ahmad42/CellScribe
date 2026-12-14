import asyncio
import tempfile
from pathlib import Path

import pytest

from cellscribe.core.problems import ProblemError
from cellscribe.modules.intake.upload import problems, receive
from cellscribe.modules.intake.upload.receive import received_upload
from cellscribe.tests.upload_bodies import BOUNDARY, body_of, file_body, part, pieces, request_of

DATA = b"date,cell\n2026-11-18,LON-1\n" * 20


def leftovers() -> set[str]:
    return {path.name for path in Path(tempfile.gettempdir()).glob("cellscribe-upload-*")}


async def attempt(chunks: list[bytes]) -> BaseException | None:
    request, _ = request_of(chunks)
    try:
        async with received_upload(request):
            return None
    except (problems.UploadProblemError, ProblemError) as error:
        return error


def run(chunks: list[bytes], **options: object) -> BaseException | None:
    return asyncio.run(attempt(chunks, **options))


def test_upload_e3_a_chunked_body_over_the_cap_without_a_length_is_413_and_stops_early(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setattr(problems, "MAX_FILE_BYTES", 1_000)
    before = leftovers()
    request, counter = request_of(pieces(file_body(b"x" * 100_000), 500))
    error = None

    async def go() -> None:
        nonlocal error
        try:
            async with received_upload(request):
                pass
        except problems.UploadProblemError as found:
            error = found

    asyncio.run(go())
    assert isinstance(error, problems.UploadProblemError)
    assert error.kind.status == 413
    assert counter.taken < 10
    assert leftovers() == before


def test_upload_e3_a_non_numeric_or_negative_content_length_does_not_crash_the_reader() -> None:
    body = file_body(DATA)

    async def go(length: str) -> int:
        request, _ = request_of([body])
        request.scope["headers"].append((b"content-length", length.encode()))
        async with received_upload(request) as found:
            return found.size

    for length in ("abc", "-5", ""):
        assert asyncio.run(go(length)) == len(DATA)


def test_upload_e3_a_declared_length_of_exactly_the_cap_is_not_refused_at_once(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    cap = receive.request_cap()
    request, _ = request_of([], length=cap)
    receive.check_declared(request)
    over, _ = request_of([], length=cap + 1)
    with pytest.raises(problems.UploadProblemError):
        receive.check_declared(over)


def test_upload_e3_a_second_file_part_or_unknown_part_leaves_no_temporary_file() -> None:
    before = leftovers()
    two = body_of(part("file", DATA, "a.csv"), part("file", DATA, "b.csv"))
    extra = body_of(part("file", DATA, "a.csv"), part("note", b"x"))
    for body in (two, extra, b"--" + BOUNDARY.encode() + b"\r\n"):
        error = run(pieces(body, 11))
        assert isinstance(error, ProblemError)
    assert leftovers() == before


def test_upload_e3_the_load_id_field_before_the_file_is_read_too() -> None:
    body = body_of(
        part("replaces_load_id", b"019a8c39-6a87-7198-a2a9-e3b4c5d6e7f8"), part("file", DATA, "a.csv")
    )

    async def go() -> tuple[int, str | None]:
        request, _ = request_of(pieces(body, 13))
        async with received_upload(request) as found:
            return found.size, found.replaces

    assert asyncio.run(go()) == (len(DATA), "019a8c39-6a87-7198-a2a9-e3b4c5d6e7f8")


def test_upload_e3_an_oversize_replaces_load_id_field_is_refused_while_reading() -> None:
    body = body_of(part("file", DATA, "a.csv"), part("replaces_load_id", b"9" * 100_000))
    error = run(pieces(body, 4096))
    assert isinstance(error, ProblemError)


def test_upload_e3_a_file_whose_bytes_contain_the_boundary_text_is_cut_only_at_the_real_boundary() -> None:
    tricky = DATA + b"\r\n--" + BOUNDARY.encode()[:-2] + b"\r\nmore"

    async def go() -> bytes:
        request, _ = request_of(pieces(file_body(tricky), 7))
        async with received_upload(request) as found:
            return found.path.read_bytes()

    assert asyncio.run(go()) == tricky


def test_upload_e3_the_declared_part_type_is_ignored() -> None:
    head = f'--{BOUNDARY}\r\nContent-Disposition: form-data; name="file"; filename="a.csv"\r\n'
    body = head.encode() + b"Content-Type: image/png\r\n\r\n" + DATA + f"\r\n--{BOUNDARY}--\r\n".encode()

    async def go() -> int:
        request, _ = request_of([body])
        async with received_upload(request) as found:
            return found.size

    assert asyncio.run(go()) == len(DATA)


# QA checks of the streamed reader: chunked bodies, lengths, odd parts and cleanup of the temporary file.
