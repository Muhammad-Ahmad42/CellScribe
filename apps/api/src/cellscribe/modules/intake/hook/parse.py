import hashlib
import re
from dataclasses import dataclass
from email.utils import getaddresses

MAX_HEADER_BLOCK = 65536
MAX_ID = 998
MAX_VALUE = 2000
MAX_ADDRESS = 254
KEPT = (
    "reply-to",
    "date",
    "in-reply-to",
    "references",
    "auto-submitted",
    "precedence",
    "list-id",
)
REFERENCE_ID = re.compile(r"<[^<>\s]+>")
BLANK_LINES = (b"\r\n\r\n", b"\n\n")


@dataclass(frozen=True)
class ParsedHeaders:
    message_id: str
    thread_key: str
    from_addr: str
    headers: dict[str, str]


def header_block_size(body: bytes) -> int:
    if body.startswith((b"\r\n", b"\n")):
        return 0
    ends = [found for found in (body.find(mark) for mark in BLANK_LINES) if found >= 0]
    return min(ends) if ends else len(body)


def clean(value: str) -> str:
    return value.replace("\x00", "")


def unfold(block: bytes) -> list[tuple[str, str]]:
    lines = block.decode("utf-8", errors="replace").replace("\r\n", "\n").split("\n")
    pairs: list[list[str]] = []
    for line in lines:
        if line[:1] in (" ", "\t") and pairs:
            pairs[-1][1] += line
        elif ":" in line:
            name, value = line.split(":", 1)
            pairs.append([name.strip().lower(), value])
    return [(name, clean(value.strip())) for name, value in pairs]


def sha_form(data: bytes) -> str:
    return "<sha256:" + hashlib.sha256(data).hexdigest() + ">"


def first_id(value: str | None) -> str | None:
    found = REFERENCE_ID.search(value or "")
    return found.group(0) if found else None


def single_address(values: list[str]) -> str:
    if len(values) != 1:
        return ""
    try:
        found = getaddresses([values[0]])
    except Exception:
        return ""
    if len(found) != 1 or not found[0][1] or "@" not in found[0][1]:
        return ""
    address = found[0][1].strip().lower()
    return address if len(address) <= MAX_ADDRESS and not re.search(r"[\s\x00-\x1f]", address) else ""


def parse_headers(raw: bytes) -> ParsedHeaders:
    try:
        return read_headers(raw)
    except Exception:
        return ParsedHeaders(sha_form(raw), sha_form(raw), "", {})


def read_headers(raw: bytes) -> ParsedHeaders:
    pairs = unfold(raw[: header_block_size(raw)])
    values: dict[str, list[str]] = {}
    for name, value in pairs:
        values.setdefault(name, []).append(value)
    message_id = (values.get("message-id") or [""])[0].strip()
    if not message_id or len(message_id) > MAX_ID:
        message_id = sha_form(raw)
    references, reply = values.get("references"), values.get("in-reply-to")
    key = first_id(references[0] if references else None) or first_id(reply[0] if reply else None)
    thread_key = (key or message_id).lower()
    if len(thread_key) > MAX_ID:
        thread_key = sha_form(thread_key.encode())
    kept = {name.replace("-", "_"): values[name][0][:MAX_VALUE] for name in KEPT if name in values}
    return ParsedHeaders(message_id, thread_key, single_address(values.get("from", [])), kept)


# Reads the header block only: the Message-ID, the thread key, the single From address and the kept headers.
