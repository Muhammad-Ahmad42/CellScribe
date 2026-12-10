import secrets
import time
from uuid import UUID

_VERSION = 0x7
_VARIANT = 0b10


def uuid7(at_ms: int | None = None) -> UUID:
    millis = time.time_ns() // 1_000_000 if at_ms is None else at_ms
    if not 0 <= millis < 1 << 48:
        raise ValueError("timestamp out of range for UUIDv7")
    rand_a = secrets.randbits(12)
    rand_b = secrets.randbits(62)
    value = (millis << 80) | (_VERSION << 76) | (rand_a << 64) | (_VARIANT << 62) | rand_b
    return UUID(int=value)


def uuid7_millis(value: UUID) -> int:
    if value.version != _VERSION:
        raise ValueError("not a UUIDv7")
    return value.int >> 80


# Makes time-ordered UUIDv7 keys in the application, with no network or database needed.
