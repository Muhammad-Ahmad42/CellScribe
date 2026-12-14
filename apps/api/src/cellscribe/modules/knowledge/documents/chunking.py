import re

TARGET_CHARS = 1200
MAX_CHARS = 1600
OVERLAP_CHARS = 150
MAX_CHUNKS = 2000
_SPACES = re.compile(r"[ \t\r\f\v]+")
_BREAKS = re.compile(r"\n{3,}")
_SENTENCE = re.compile(r"(?<=[.!?])\s+")


def tidy(text: str) -> str:
    lines = (_SPACES.sub(" ", line).strip() for line in text.replace("\r\n", "\n").split("\n"))
    return _BREAKS.sub("\n\n", "\n".join(lines)).strip()


def split_sentence(sentence: str) -> list[str]:
    parts: list[str] = []
    rest = sentence
    while len(rest) > MAX_CHARS:
        parts.append(rest[:MAX_CHARS])
        rest = rest[MAX_CHARS - OVERLAP_CHARS :]
    return [*parts, rest] if rest else parts


def split_long(paragraph: str) -> list[str]:
    parts: list[str] = []
    for sentence in _SENTENCE.split(paragraph):
        parts.extend(split_sentence(sentence))
    return parts


def pieces(text: str) -> list[str]:
    found: list[str] = []
    for paragraph in (each for each in text.split("\n\n") if each.strip()):
        found.extend([paragraph] if len(paragraph) <= MAX_CHARS else split_long(paragraph))
    return found


def chunk_text(text: str) -> list[str]:
    chunks: list[str] = []
    current = ""
    for piece in pieces(tidy(text)):
        if current and len(current) + len(piece) + 2 > TARGET_CHARS:
            chunks.append(current)
            current = current[-OVERLAP_CHARS:].lstrip() + "\n\n" + piece
            continue
        current = f"{current}\n\n{piece}" if current else piece
    if current:
        chunks.append(current)
    return chunks[:MAX_CHUNKS]


# Splits text into chunks of about 1,200 characters on paragraph and sentence ends, with a short overlap.
