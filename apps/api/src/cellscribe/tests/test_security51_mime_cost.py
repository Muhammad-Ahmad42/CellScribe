import contextlib
import time
from collections.abc import Callable

import pytest

from cellscribe.modules.intake.gate.message import MessageLimitError, parse_message

BUDGET = 0.5
TOP = b"From: a@b.example\r\nContent-Type: multipart/mixed; boundary=X\r\n\r\n"


def _many_parts() -> bytes:
    return TOP + b"--X\r\n\r\n" * 60_000 + b"--X--\r\n"


def _continuations() -> bytes:
    pairs = b"; ".join(b"filename*%d=a" % number for number in range(12_000))
    return TOP + b"--X\r\nContent-Disposition: attachment; " + pairs + b"\r\n\r\nx\r\n--X--\r\n"


def _dotted_address() -> bytes:
    return b"From: a@b.example\r\nTo: " + b"." * 20_000 + b"\r\n\r\nbody"


@pytest.mark.parametrize("build", [_many_parts, _continuations, _dotted_address])
def test_hostile_mime_is_refused_or_parsed_within_budget(build: Callable[[], bytes]) -> None:
    raw = build()
    started = time.perf_counter()
    with contextlib.suppress(MessageLimitError):
        parse_message(raw)
    assert time.perf_counter() - started < BUDGET


# A hostile message must cost almost nothing to parse, because the parse runs on the worker's event loop.
