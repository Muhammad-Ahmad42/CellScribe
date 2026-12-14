import asyncio
import functools
import hashlib
from collections.abc import Callable, Coroutine
from pathlib import Path

import pytest

from cellscribe.core.idempotency.upload import upload_hash
from cellscribe.core.problems import ProblemError
from cellscribe.modules.intake.upload import problems, receive
from cellscribe.modules.intake.upload.receive import received_upload
from cellscribe.tests.upload_bodies import (
    BOUNDARY,
    body_of,
    file_body,
    part,
    pieces,
    request_of,
)


def sync[**P](test: Callable[P, Coroutine[object, object, None]]) -> Callable[P, None]:
    @functools.wraps(test)
    def run(*args: P.args, **kwargs: P.kwargs) -> None:
        asyncio.run(test(*args, **kwargs))

    return run


CSV = b"date,cell,drop_rate\n2026-11-18,LON-0042,0.4\n" * 50


async def read(chunks: list[bytes]) -> tuple[bytes, int, str, str | None, bool]:
    request, _ = request_of(chunks)
    async with received_upload(request) as found:
        kept = found.path.read_bytes()
        got = (kept, found.size, found.name, found.replaces, found.path.exists())
        assert found.sha256 == hashlib.sha256(kept).digest()
    assert not found.path.exists()
    return got


@sync
async def test_a_file_and_a_load_id_are_read_hashed_and_the_temporary_file_is_removed() -> None:
    load = "019a8c39-6a87-7198-a2a9-e3b4c5d6e7f8"
    body = file_body(CSV, "dir/KPI.csv", load)
    assert await read(pieces(body, 37)) == (CSV, len(CSV), "dir/KPI.csv", load, True)


@sync
async def test_a_declared_length_over_the_cap_is_refused_before_any_byte_is_read() -> None:
    request, counter = request_of([b"x"], length=receive.request_cap() + 1)
    with pytest.raises(problems.UploadProblemError) as caught:
        async with received_upload(request):
            pass
    assert (caught.value.kind, counter.taken) == (problems.FILE_TOO_LARGE, 0)
    assert caught.value.extra["limits"] == problems.LIMITS


@sync
async def test_a_counted_overflow_stops_reading_the_body(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(problems, "MAX_FILE_BYTES", 1_000)
    monkeypatch.setattr(receive, "WRAPPING_BYTES", 500)
    head = part("file", b"", "big.csv")[: -len(b"\r\n")]
    chunks = [head] + [b"a" * 100] * 1_000
    request, counter = request_of(chunks)
    with pytest.raises(problems.UploadProblemError) as caught:
        async with received_upload(request):
            pass
    assert caught.value.kind == problems.FILE_TOO_LARGE
    assert counter.taken <= 16


@sync
async def test_a_file_over_the_limit_inside_the_wrapping_allowance_is_too_large(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setattr(problems, "MAX_FILE_BYTES", 1_000)
    request, _ = request_of(pieces(file_body(b"a" * 1_001), 64))
    with pytest.raises(problems.UploadProblemError) as caught:
        async with received_upload(request):
            pass
    assert caught.value.kind == problems.FILE_TOO_LARGE


@sync
async def test_a_file_of_exactly_the_limit_is_read(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(problems, "MAX_FILE_BYTES", 1_000)
    found = await read(pieces(file_body(b"a" * 1_000), 64))
    assert found[1] == 1_000


@sync
@pytest.mark.parametrize(
    "body",
    [
        body_of(part("replaces_load_id", b"x")),
        body_of(part("file", b"a", "a.csv"), part("file", b"b", "b.csv")),
        body_of(part("file", b"a", "a.csv"), part("source", b"x")),
        body_of(part("file", b"a", "a.csv"), part("replaces_load_id", b"x" * 65)),
        f'--{BOUNDARY}\r\nContent-Disposition: form-data; name="file"; filename="a.csv"\r\n\r\nabc'.encode(),
    ],
    ids=["no-file", "two-files", "other-part", "long-load-id", "cut-off"],
)
async def test_bodies_that_are_not_one_file_are_validation_problems(body: bytes) -> None:
    request, _ = request_of(pieces(body, 50))
    with pytest.raises(ProblemError) as caught:
        async with received_upload(request):
            pass
    assert caught.value.kind.status == 422
    assert caught.value.errors


@sync
async def test_a_body_that_is_not_multipart_is_a_validation_problem() -> None:
    request, _ = request_of([b'{"a":1}'], content_type="application/json")
    with pytest.raises(ProblemError) as caught:
        async with received_upload(request):
            pass
    assert caught.value.kind.status == 422


@sync
async def test_the_temporary_file_is_removed_when_the_read_fails(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    monkeypatch.setattr("tempfile.tempdir", str(tmp_path))
    request, _ = request_of(pieces(body_of(part("file", b"a", "a.csv"), part("x", b"y")), 20))
    with pytest.raises(ProblemError):
        async with received_upload(request):
            pass
    assert await asyncio.to_thread(lambda: list(tmp_path.iterdir())) == []


def test_the_fingerprint_follows_the_file_name_and_replaced_load_not_the_boundary() -> None:
    sha = hashlib.sha256(CSV).digest()
    first = upload_hash("POST", "/v1/workspaces/a/files", sha, "KPI.csv", None)
    assert first == upload_hash("post", "/v1/workspaces/a/files", sha, "KPI.csv", None)
    assert first != upload_hash("POST", "/v1/workspaces/a/files", sha, "Other.csv", None)
    assert first != upload_hash("POST", "/v1/workspaces/b/files", sha, "KPI.csv", None)
    assert first != upload_hash(
        "POST", "/v1/workspaces/a/files", hashlib.sha256(b"x").digest(), "KPI.csv", None
    )
    load = __import__("uuid").UUID("019a8c39-6a87-7198-a2a9-e3b4c5d6e7f8")
    assert first != upload_hash("POST", "/v1/workspaces/a/files", sha, "KPI.csv", load)


# The streamed read of an upload: parts, hashing, the declared and counted caps, refusals and clean-up.
