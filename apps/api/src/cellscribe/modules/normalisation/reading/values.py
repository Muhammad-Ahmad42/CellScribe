import math
import re
from collections.abc import Sequence
from datetime import date, datetime, timedelta

from cellscribe.modules.normalisation.reading.staged import (
    BLANK,
    MISSING,
    NIL,
    NOT_A_NUMBER,
    PRESENT,
    SLASH_ZERO,
)

SLASH_ZERO_TEXTS = frozenset({"/0", "#div/0!", "#div/0"})
ISO = re.compile(r"^(\d{4})-(\d{2})-(\d{2})(?:[T ].*)?$")
COMPACT = re.compile(r"^\d{8}$")
MAX_SERIAL = 2_958_465
EPOCH_1900 = date(1899, 12, 30)
EPOCH_1904 = date(1904, 1, 1)
LEAP_BUG = 60


def parse_number(text: str, decimal_comma: bool = False) -> tuple[float, int]:
    cleaned = text.strip()
    if not cleaned:
        return MISSING, BLANK
    lowered = cleaned.lower()
    if lowered == "nil":
        return MISSING, NIL
    if lowered in SLASH_ZERO_TEXTS:
        return MISSING, SLASH_ZERO
    number = _to_float(cleaned, decimal_comma)
    if number is None:
        return MISSING, NOT_A_NUMBER
    return number, PRESENT


def _to_float(text: str, decimal_comma: bool) -> float | None:
    body = text.removesuffix("%").strip()
    swap = decimal_comma and "." not in body
    body = body.replace(",", "." if swap else "")
    try:
        number = float(body)
    except ValueError:
        return None
    return number if math.isfinite(number) else None


def serial_to_date(serial: float, system: int = 1900) -> date | None:
    whole = math.floor(serial)
    if not 1 <= whole <= MAX_SERIAL:
        return None
    if system == 1904:
        return EPOCH_1904 + timedelta(days=whole)
    if whole == LEAP_BUG:
        return None
    shift = whole if whole > LEAP_BUG else whole + 1
    return EPOCH_1900 + timedelta(days=shift)


def parse_day(text: str, formats: Sequence[str] = (), system: int = 1900) -> date | None:
    cleaned = text.strip()
    if not cleaned:
        return None
    try:
        return _parse_day(cleaned, formats, system)
    except (ValueError, OverflowError):
        return None


def _parse_day(text: str, formats: Sequence[str], system: int) -> date | None:
    iso = ISO.match(text)
    if iso:
        return date(int(iso.group(1)), int(iso.group(2)), int(iso.group(3)))
    if COMPACT.match(text):
        return datetime.strptime(text, "%Y%m%d").date()
    number = _to_float(text, False)
    if number is not None:
        return serial_to_date(number, system)
    for pattern in formats:
        try:
            return datetime.strptime(text, pattern).date()
        except ValueError:
            continue
    return None


# Reads one figure (with the reason it is missing) and one date, from text, Excel serials or a pack's formats.
