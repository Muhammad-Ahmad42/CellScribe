import re
import unicodedata
from dataclasses import dataclass
from decimal import Decimal

from cellscribe.modules.ai.checker.digits import normalise
from cellscribe.modules.ai.types import Packet

COUNT_UNITS = frozenset(
    ("day", "user", "attempt", "call", "session", "request", "setup", "bearer", "connection", "handover")
)
_COUNT = "|".join(f"{word}s?" for word in sorted(COUNT_UNITS))
UNITS = f"dBm|dB|kbps|Mbps|Gbps|kHz|MHz|GHz|Hz|ms|min|km|PRBs?|Erlangs?|failed|{_COUNT}|s|h|m"
_NB = chr(0xA0)
_NUMBER = re.compile(
    rf"(?<![\d.,])(?P<num>\d{{1,3}}(?:[,{_NB}]\d{{3}})+(?!\d)(?:\.\d+)?|\d+(?:[.,]\d+)?|\.\d+)"
    rf"(?:[ {_NB}]?(?P<unit>%|(?:{UNITS})(?![A-Za-z0-9])))?"
)
_GENERATION = re.compile(r"\b[2-5]G\b")
_PLACEHOLDER = re.compile(r"\{[A-Za-z_]\w*\}")


@dataclass(frozen=True)
class Figure:
    start: int
    end: int
    written: str
    value: Decimal
    places: int
    unit: str


def canonical_unit(unit: str) -> str:
    low = unit.lower()
    return low[:-1] if low.endswith("s") and low[:-1] in COUNT_UNITS else low


def _blank(text: str, pattern: re.Pattern[str]) -> str:
    return pattern.sub(lambda m: " " * len(m.group()), text)


def mask(text: str, packet: Packet) -> str:
    tokens = (normalise(t) for t in (*packet.identifiers, *packet.dates))
    for token in sorted(tokens, key=len, reverse=True):
        if token:
            text = text.replace(token, " " * len(token))
    for pattern in (_GENERATION, _PLACEHOLDER):
        text = _blank(text, pattern)
    return text


def _value(raw: str) -> tuple[Decimal, int]:
    raw = raw.replace(_NB, "")
    if "," in raw and "." not in raw and not re.fullmatch(r"\d{1,3}(,\d{3})+", raw):
        raw = raw.replace(",", ".")
    raw = raw.replace(",", "")
    places = len(raw.split(".")[1]) if "." in raw else 0
    return Decimal(raw), places


def _stray_numerals(flat: str, text: str) -> list[Figure]:
    found = []
    for index, ch in enumerate(flat):
        number = None if ch.isascii() else unicodedata.numeric(ch, None)
        if number is not None:
            value = Decimal(repr(number))
            places = len(str(value).partition(".")[2])
            found.append(Figure(index, index + 1, text[index], value, places, ""))
    return found


def extract(text: str, packet: Packet) -> list[Figure]:
    flat = mask(normalise(text), packet)
    figures = []
    for m in _NUMBER.finditer(flat):
        value, places = _value(m.group("num"))
        start = m.start()
        if start > 0 and flat[start - 1] == "-" and (start == 1 or flat[start - 2].isspace()):
            start, value = start - 1, -value
        figures.append(Figure(start, m.end(), text[start : m.end()], value, places, m.group("unit") or ""))
    return sorted([*figures, *_stray_numerals(flat, text)], key=lambda each: each.start)


# Finds every figure in a text, after hiding allowed identifiers, dates and generations.
