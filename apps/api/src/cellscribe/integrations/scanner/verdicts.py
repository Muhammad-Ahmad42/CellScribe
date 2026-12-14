import re
from collections.abc import AsyncIterable
from dataclasses import dataclass
from typing import Literal, Protocol, runtime_checkable

Verdict = Literal["clean", "infected", "not_checked"]
NotCheckedReason = Literal["unreachable", "timed_out", "too_large", "unexpected_answer"]
UNKNOWN_THREAT = "unknown"
_THREAT_CHARACTER = re.compile(r"[^A-Za-z0-9._:/-]")
_THREAT_START = re.compile(r"^[^A-Za-z0-9]+")


@dataclass(frozen=True)
class ScanResult:
    verdict: Verdict
    threat: str | None = None
    reason: NotCheckedReason | None = None


CLEAN = ScanResult("clean")


def infected(name: str) -> ScanResult:
    cleaned = _THREAT_START.sub("", _THREAT_CHARACTER.sub("", name))[:128]
    return ScanResult("infected", threat=cleaned or UNKNOWN_THREAT)


def not_checked(reason: NotCheckedReason) -> ScanResult:
    return ScanResult("not_checked", reason=reason)


@runtime_checkable
class Scanner(Protocol):
    async def scan(self, chunks: AsyncIterable[bytes]) -> ScanResult: ...


# Scan verdicts: clean, infected with a cleaned threat name, or not checked with a reason code.
