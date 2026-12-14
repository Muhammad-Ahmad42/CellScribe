import re
from dataclasses import dataclass, field

QUOTE_MARK = chr(1)
_HEAD = re.compile(r"^\s*([a-z][a-z0-9_-]*)\s*=\s*([a-z]+)(?:\s+(.*))?$", re.DOTALL)
_PROPERTY = re.compile(r"([a-z0-9_-]+\.[a-z0-9_-]+)\s*=\s*([^\s]+)")
_PLACEHOLDER = re.compile(rf"{QUOTE_MARK}(\d+){QUOTE_MARK}")
_CONTROL = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")
_METHOD_VERSION = re.compile(r"^(\w+)(?:/\d+)?$")


@dataclass(frozen=True)
class MethodResult:
    method: str
    verdict: str
    properties: dict[str, str] = field(default_factory=dict)


def _split(raw: str) -> tuple[list[str], list[str]] | None:
    segments: list[str] = []
    quoted: list[str] = []
    current: list[str] = []
    depth = 0
    index = 0
    while index < len(raw):
        char = raw[index]
        if depth:
            index += 2 if char == "\\" else 1
            if char != "\\":
                depth += (char == "(") - (char == ")")
            continue
        if char == "\\":
            return None
        if char == '"':
            value, index = _read_quoted(raw, index + 1)
            if value is None:
                return None
            quoted.append(value)
            current.append(f"{QUOTE_MARK}{len(quoted) - 1}{QUOTE_MARK}")
            continue
        if char == "(":
            depth, index = 1, index + 1
            current.append(" ")
            continue
        if char == ")":
            return None
        if char == ";":
            segments.append("".join(current))
            current = []
        else:
            current.append(char)
        index += 1
    if depth:
        return None
    segments.append("".join(current))
    return segments, quoted


def _read_quoted(raw: str, start: int) -> tuple[str | None, int]:
    out: list[str] = []
    index = start
    while index < len(raw):
        char = raw[index]
        if char == "\\" and index + 1 < len(raw):
            out.append(raw[index + 1])
            index += 2
            continue
        if char == '"':
            return "".join(out), index + 1
        out.append(char)
        index += 1
    return None, index


def _value(token: str, quoted: list[str]) -> str:
    return _PLACEHOLDER.sub(lambda found: quoted[int(found.group(1))], token)


def _one(segment: str, quoted: list[str]) -> MethodResult | None:
    matched = _HEAD.match(segment)
    if not matched:
        return None
    method = _METHOD_VERSION.match(matched.group(1))
    properties: dict[str, str] = {}
    for key, token in _PROPERTY.findall(matched.group(3) or ""):
        properties.setdefault(key, _value(token, quoted))
    return MethodResult(method.group(1) if method else matched.group(1), matched.group(2), properties)


def parse(raw: str) -> list[MethodResult] | None:
    lowered = raw.lower()
    if _CONTROL.search(lowered) or QUOTE_MARK in lowered:
        return None
    split = _split(lowered)
    if split is None:
        return None
    segments, quoted = split
    found = []
    for position, segment in enumerate(segments):
        if position == 0 and "=" not in segment:
            continue
        result = _one(segment, quoted)
        if result is not None:
            found.append(result)
    return found


# Reads the signed Authentication-Results value; unclosed quotes or comments fail closed.
