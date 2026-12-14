import asyncio
import uuid

from cellscribe.core.problems import ProblemError
from cellscribe.modules.intake.upload.receive import received_upload
from cellscribe.tests.upload_bodies import body_of, part, request_of


async def outcome(chunks: list[bytes], content_type: str | None = None) -> object:
    request, _ = request_of(chunks, content_type) if content_type else request_of(chunks)
    try:
        async with received_upload(request) as received:
            return received
    except ProblemError as error:
        return error


def test_security51_a_boundary_over_256_bytes_is_refused_as_a_problem_not_an_unhandled_error() -> None:
    boundary = "b" * 300
    body = f"--{boundary}--\r\n".encode()
    result = asyncio.run(outcome([body], f"multipart/form-data; boundary={boundary}"))
    assert isinstance(result, ProblemError)


def test_security51_a_repeated_replaces_load_id_part_is_refused() -> None:
    parts = [part("file", b"a,b\n1,2\n", "k.csv"), part("replaces_load_id", str(uuid.uuid4()).encode())]
    parts += [part("replaces_load_id", b"") for _ in range(2)]
    result = asyncio.run(outcome([body_of(*parts)]))
    assert isinstance(result, ProblemError)


# Probes for the multipart edge cases: an over-long boundary and a repeated replaces_load_id part.
