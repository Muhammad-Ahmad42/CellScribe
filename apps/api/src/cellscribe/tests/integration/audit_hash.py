import hashlib
import json
from dataclasses import dataclass
from decimal import Decimal

FORMAT_VERSION = 1
_ESCAPES = {'"': '\\"', "\\": "\\\\", "\b": "\\b", "\f": "\\f", "\n": "\\n", "\r": "\\r", "\t": "\\t"}

Json = None | bool | int | Decimal | str | list["Json"] | dict[str, "Json"]


def _string(value: str) -> str:
    parts = [_ESCAPES.get(char) or (f"\\u{ord(char):04x}" if char < " " else char) for char in value]
    return '"' + "".join(parts) + '"'


def jsonb_text(value: Json) -> str:
    if value is None or isinstance(value, bool):
        return {None: "null", True: "true", False: "false"}[value]
    if isinstance(value, int):
        return str(value)
    if isinstance(value, Decimal):
        return format(value, "f")
    if isinstance(value, str):
        return _string(value)
    if isinstance(value, list):
        return "[" + ", ".join(jsonb_text(item) for item in value) + "]"
    keys = sorted(value, key=lambda key: (len(key.encode()), key.encode()))
    return "{" + ", ".join(f"{_string(key)}: {jsonb_text(value[key])}" for key in keys) + "}"


def parse(text: str) -> Json:
    found: Json = json.loads(text, parse_float=Decimal)
    return found


@dataclass(frozen=True)
class Link:
    kind: str
    scope: str
    seq: int
    at: str
    actor: str
    action: str
    target: str
    detail: str
    ref: str | None

    def hash_after(self, previous: bytes) -> bytes:
        fields: list[Json] = [
            FORMAT_VERSION,
            self.kind,
            self.scope,
            self.seq,
            self.at,
            self.actor,
            self.action,
        ]
        fields += [self.target, parse(self.detail), self.ref]
        return hashlib.sha256(previous + jsonb_text(fields).encode("utf-8")).digest()


# An audit-chain verifier outside the database: PostgreSQL's jsonb text form of the versioned link array.
