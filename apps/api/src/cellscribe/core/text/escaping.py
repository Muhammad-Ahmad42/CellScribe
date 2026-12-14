import unicodedata
from collections.abc import Iterable

HIDDEN_POINTS = frozenset(
    (
        0x061C,
        0x00AD,
        0x180E,
        *range(0x200B, 0x2010),
        *range(0x2028, 0x202F),
        *range(0x2060, 0x2065),
        *range(0x2066, 0x206A),
        *range(0xFE00, 0xFE10),
        0xFEFF,
        *range(0xE0001, 0xE0080),
        *range(0xE0100, 0xE01F0),
    )
)
CONTROL_POINTS = frozenset((*range(0x00, 0x20), *range(0x7F, 0xA0)))
BREAKS_KEPT = frozenset((0x09, 0x0A))
FORMAT = "Cf"


def is_hidden(character: str) -> bool:
    point = ord(character)
    return point in HIDDEN_POINTS or point in CONTROL_POINTS or unicodedata.category(character) == FORMAT


def _token(point: int) -> str:
    return f"[U+{point:04X}]"


def _pieces(text: str, kept: frozenset[int]) -> Iterable[str]:
    for character in text:
        point = ord(character)
        yield _token(point) if is_hidden(character) and point not in kept else character


def _clipped(pieces: Iterable[str], limit: int) -> str:
    out: list[str] = []
    used = 0
    for piece in pieces:
        if used + len(piece) > limit:
            break
        out.append(piece)
        used += len(piece)
    return "".join(out)


def escape_line(text: str, limit: int) -> str:
    return _clipped(_pieces(text, frozenset()), limit)


def escape_body(text: str, limit: int) -> str:
    unified = text.replace("\r\n", "\n").replace("\r", "\n")
    return _clipped(_pieces(unified, BREAKS_KEPT), limit)


# Invisible and control characters made visible as [U+XXXX], clipped whole.
