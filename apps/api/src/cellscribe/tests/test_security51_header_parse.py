import pytest

from cellscribe.modules.intake.gate.message import MessageLimitError, parse_message
from cellscribe.modules.intake.hook import parse

BASE = b"From: a@example.com\r\nSubject: s\r\n"


def _raw(header: str) -> bytes:
    return BASE + header.encode() + b"\r\n\r\nbody\r\n"


@pytest.mark.parametrize(
    "header",
    ["To: " + "(" * 3000, "To: " + "g:;" * 500, "From: " + "a:" * 1000 + "a"],
)
def test_security51_header_errors_become_a_limit_error(header: str) -> None:
    try:
        parse_message(_raw(header))
    except MessageLimitError:
        return
    except Exception as error:
        pytest.fail(f"escaped as {type(error).__name__}")


def test_security51_hook_parse_headers_survives_deep_from() -> None:
    raw = b"From: " + b"a:" * 1000 + b"a\r\nSubject: s\r\n\r\nbody\r\n"
    try:
        parse.parse_headers(raw)
    except RecursionError:
        pytest.fail("RecursionError escaped the hook parser")


# Reproduces the escape of header parsing errors from the gate and the hook.
