import asyncio
from collections.abc import AsyncIterator

import pytest

from cellscribe.integrations.scanner.clamd import ClamdScanner, read_answer
from cellscribe.integrations.scanner.settings import load_scanner_settings
from cellscribe.integrations.scanner.verdicts import ScanResult
from cellscribe.tests.fake_clamd import Mode, built_test_virus, free_port, running_clamd


async def chunks(*parts: bytes) -> AsyncIterator[bytes]:
    for part in parts:
        yield part


async def scan(mode: Mode, *parts: bytes, limit: int = 1024 * 1024, seconds: float = 2) -> ScanResult:
    async with running_clamd(mode) as fake:
        return await ClamdScanner("127.0.0.1", fake.port, seconds, limit).scan(chunks(*parts))


def test_a_clean_stream_is_clean_and_arrives_whole() -> None:
    assert asyncio.run(scan("scan", b"cell,kpi\n", b"x" * 200_000)).verdict == "clean"


def test_the_test_virus_is_found_with_its_name() -> None:
    virus = built_test_virus()
    assert len(virus) == 68
    found = asyncio.run(scan("scan", b"cell,kpi\n", virus[:30], virus[30:]))
    assert (found.verdict, found.threat) == ("infected", "Eicar-Test-Signature")


@pytest.mark.parametrize(
    ("mode", "reason"), [("garbled", "unexpected_answer"), ("close", "unexpected_answer")]
)
def test_any_other_answer_is_not_checked(mode: Mode, reason: str) -> None:
    found = asyncio.run(scan(mode, b"cell,kpi\n"))
    assert (found.verdict, found.reason) in {("not_checked", reason), ("not_checked", "unreachable")}


def test_a_silent_scanner_times_out_and_a_missing_one_is_unreachable() -> None:
    assert asyncio.run(scan("silent", b"x", seconds=1)).reason == "timed_out"
    missing = ClamdScanner("127.0.0.1", free_port(), 2)
    assert asyncio.run(missing.scan(chunks(b"x"))).reason == "unreachable"


def test_a_stream_over_the_limit_is_not_sent_whole() -> None:
    found = asyncio.run(scan("scan", b"x" * 600, b"y" * 600, limit=1000))
    assert (found.verdict, found.reason) == ("not_checked", "too_large")


def test_answers_are_read_strictly_and_threat_names_cleaned() -> None:
    assert read_answer(b"stream: OK\0").verdict == "clean"
    assert read_answer(b"stream: <b>Evil</b>\x1b[31m FOUND\0").threat == "bEvil/b31m"
    assert read_answer(b"stream: ;;; FOUND\0").threat == "unknown"
    for answer in (b"INSTREAM size limit exceeded. ERROR\0", b"stream: OK FOUND? no\0", b"\0", b"OK\0"):
        assert read_answer(answer).verdict == "not_checked"


def test_scanner_settings_have_no_defaults() -> None:
    with pytest.raises(ValueError, match="host"):
        load_scanner_settings({})
    found = load_scanner_settings(
        {
            "CELLSCRIBE_SCANNER_HOST": "clamav",
            "CELLSCRIBE_SCANNER_PORT": "3310",
            "CELLSCRIBE_SCANNER_TIMEOUT_SECONDS": "30",
        }
    )
    assert (found.host, found.port, found.timeout_seconds) == ("clamav", 3310, 30)


# The INSTREAM client against a fake clamd: clean, the test virus, odd answers, silence, no scanner, size cap.
