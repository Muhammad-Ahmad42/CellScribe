import asyncio
import email
import email.policy
import re
from collections.abc import AsyncIterator, Iterator
from dataclasses import dataclass
from email.header import decode_header, make_header
from email.message import Message
from email.utils import getaddresses, parseaddr
from html.parser import HTMLParser

MAX_BYTES = 26_214_400
MAX_PARTS = 100
MAX_DEPTH = 10
MAX_HEADER_BYTES = 64 * 1024
MAX_PART_HEADER_BYTES = 16 * 1024
MAX_DELIMITERS = 2 * MAX_PARTS + 2 * MAX_DEPTH
PARSE_SECONDS = 10.0
TEXT_TYPES = ("text/plain", "text/html")
_BLANK = re.compile(rb"\r?\n\r?\n")
_DELIMITER = re.compile(rb"^--[^\r\n]*\r?\n", re.MULTILINE)


class MessageLimitError(Exception):
    def __init__(self, why: str) -> None:
        super().__init__(why)
        self.why = why


@dataclass(frozen=True)
class Attachment:
    name: str
    data: bytes


@dataclass(frozen=True)
class ParsedMessage:
    subject: str
    from_name: str
    names: tuple[str, ...]
    body: str
    attachments: tuple[Attachment, ...]


class _Text(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.pieces: list[str] = []
        self.skipping = 0

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        self.skipping += tag in ("script", "style")
        if tag in ("br", "p", "div", "tr", "li"):
            self.pieces.append("\n")

    def handle_endtag(self, tag: str) -> None:
        self.skipping = max(0, self.skipping - (tag in ("script", "style")))

    def handle_data(self, data: str) -> None:
        if not self.skipping:
            self.pieces.append(data)


def html_text(markup: str) -> str:
    reader = _Text()
    reader.feed(markup)
    reader.close()
    return "".join(reader.pieces)


async def read_raw(chunks: AsyncIterator[bytes]) -> bytes:
    data = bytearray()
    async for chunk in chunks:
        data += chunk
        if len(data) > MAX_BYTES:
            raise MessageLimitError("size")
    found = _BLANK.search(data)
    if (found.start() if found else len(data)) > MAX_HEADER_BYTES:
        raise MessageLimitError("headers")
    return bytes(data)


def leaves(message: Message, depth: int = 1, seen: list[int] | None = None) -> Iterator[Message]:
    counter = seen if seen is not None else [0]
    counter[0] += 1
    if counter[0] > MAX_PARTS:
        raise MessageLimitError("parts")
    if depth > MAX_DEPTH:
        raise MessageLimitError("depth")
    payload = message.get_payload() if message.is_multipart() else None
    if isinstance(payload, list):
        for part in payload:
            if isinstance(part, Message):
                yield from leaves(part, depth + 1, counter)
    else:
        yield message


def _decoded(value: object) -> str:
    try:
        return str(make_header(decode_header(str(value or ""))))
    except (LookupError, ValueError, UnicodeError, IndexError):
        return str(value or "")


def _text_of(part: Message) -> str:
    raw = part.get_payload(decode=True)
    if not isinstance(raw, bytes):
        return ""
    try:
        return raw.decode(part.get_content_charset() or "utf-8", "replace")
    except (LookupError, UnicodeError):
        return raw.decode("utf-8", "replace")


def _is_attachment(part: Message) -> bool:
    kind = part.get_content_type()
    return (
        part.get_filename() is not None
        or part.get_content_disposition() == "attachment"
        or (kind not in TEXT_TYPES)
    )


def _header(message: Message, name: str) -> str:
    return _decoded(message.get(name, ""))


def _name_of(part: Message, number: int) -> str:
    found = part.get_filename()
    return _decoded(found) if found else f"attachment-{number}"


def _body(parts: list[Message]) -> str:
    plain = next((p for p in parts if p.get_content_type() == "text/plain" and not _is_attachment(p)), None)
    if plain is not None:
        return _text_of(plain)
    page = next((p for p in parts if p.get_content_type() == "text/html" and not _is_attachment(p)), None)
    return html_text(_text_of(page)) if page is not None else ""


def _names(message: Message) -> tuple[str, ...]:
    found = [parseaddr(_header(message, "from"))[0]]
    for field in ("to", "cc"):
        found.extend(name for name, _ in getaddresses([_header(message, field)]))
    return tuple(name for name in found if name)


def scan_limits(raw: bytes) -> None:
    marks = []
    for found in _DELIMITER.finditer(raw):
        marks.append(found.end())
        if len(marks) > MAX_DELIMITERS:
            raise MessageLimitError("parts")
    for start in marks:
        if _BLANK.search(raw, start, start + MAX_PART_HEADER_BYTES + 4) is None:
            tail = raw[start : start + MAX_PART_HEADER_BYTES + 4]
            if len(tail) > MAX_PART_HEADER_BYTES:
                raise MessageLimitError("headers")


def parse_message(raw: bytes) -> ParsedMessage:
    try:
        scan_limits(raw)
        message = email.message_from_bytes(raw, policy=email.policy.compat32)
        parts = list(leaves(message))
        files = []
        for number, part in enumerate((p for p in parts if _is_attachment(p)), start=1):
            data = part.get_payload(decode=True)
            files.append(Attachment(_name_of(part, number), data if isinstance(data, bytes) else b""))
        from_name = parseaddr(_header(message, "from"))[0]
        return ParsedMessage(
            _header(message, "subject"), from_name, _names(message), _body(parts), tuple(files)
        )
    except MessageLimitError:
        raise
    except RecursionError as error:
        raise MessageLimitError("depth") from error
    except Exception as error:
        raise MessageLimitError("parse") from error


async def parse_message_bounded(raw: bytes, seconds: float = PARSE_SECONDS) -> ParsedMessage:
    try:
        return await asyncio.wait_for(asyncio.to_thread(parse_message, raw), seconds)
    except TimeoutError as error:
        raise MessageLimitError("time") from error


# The raw message read within its limits and parsed off the event loop: text, names and attachments.
