import re
from collections.abc import Iterable

from cellscribe.core.text.patterns import EMAIL, EMAIL_MARK, IMSI, IMSI_MARK, PHONE, PHONE_MARK

INPUT_LIMIT = 100_000
NAME_MARK = "[name]"
HEADER_MARK = "[header value]"
MIN_NAME = 3
HEADER_NAMES = frozenset(
    (
        "from",
        "to",
        "cc",
        "bcc",
        "reply-to",
        "sender",
        "return-path",
        "delivered-to",
        "subject",
        "date",
        "message-id",
        "in-reply-to",
        "references",
        "received",
        "authentication-results",
    )
)
HEADER_LINE = re.compile(r"^(?P<name>[A-Za-z][A-Za-z0-9-]{1,30}):[ \t]*(?P<value>\S.*)$", re.MULTILINE)


def _header(found: re.Match[str]) -> str:
    name = found.group("name")
    lowered = name.lower()
    if lowered in HEADER_NAMES or lowered.startswith("x-"):
        return f"{name}: {HEADER_MARK}"
    return found.group(0)


def _names_pattern(names: Iterable[str]) -> re.Pattern[str] | None:
    wanted = sorted({name.strip() for name in names if len(name.strip()) >= MIN_NAME}, key=len, reverse=True)
    if not wanted:
        return None
    return re.compile("|".join(re.escape(name) for name in wanted), re.IGNORECASE)


def mask(text: str, names: Iterable[str] = ()) -> str:
    masked = HEADER_LINE.sub(_header, text[:INPUT_LIMIT])
    masked = EMAIL.sub(EMAIL_MARK, masked)
    masked = IMSI.sub(IMSI_MARK, masked)
    masked = PHONE.sub(PHONE_MARK, masked)
    pattern = _names_pattern(names)
    return masked if pattern is None else pattern.sub(NAME_MARK, masked)


# Masking by code: header-like lines, email addresses, IMSIs, phone numbers and header names.
