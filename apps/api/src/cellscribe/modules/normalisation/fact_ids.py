import base64
import binascii
import struct
from datetime import date

from cellscribe.modules.normalisation.analysis_types import FactKey, FactKind

KINDS: tuple[FactKind, ...] = ("kpi_value", "baseline")
LAYOUT = struct.Struct(">IHI")
SLOT_MAX = 0xFFFF
CELL_MAX = 0xFFFFFFFF


def _opaque(key: FactKey) -> str:
    raw = LAYOUT.pack(key.cell_id, key.slot, key.day.toordinal())
    return base64.urlsafe_b64encode(raw).decode("ascii").rstrip("=")


def fact_id(key: FactKey) -> str:
    if key.kind not in KINDS:
        raise ValueError("this kind of fact has no ID yet")
    if not 1 <= key.cell_id <= CELL_MAX or not 1 <= key.slot <= SLOT_MAX:
        raise ValueError("the cell or the slot is out of range")
    return f"{key.kind}.{_opaque(key)}"


def _decode(opaque: str) -> bytes | None:
    try:
        raw = base64.urlsafe_b64decode(opaque + "=" * (-len(opaque) % 4))
    except (binascii.Error, ValueError):
        return None
    return raw if len(raw) == LAYOUT.size else None


def read_fact_id(text: str) -> FactKey | None:
    kind, dot, opaque = text.partition(".")
    if not dot or kind not in KINDS or not opaque.isascii():
        return None
    raw = _decode(opaque)
    if raw is None:
        return None
    cell, slot, ordinal = LAYOUT.unpack(raw)
    try:
        day = date.fromordinal(ordinal)
    except ValueError:
        return None
    key = FactKey("kpi_value" if kind == "kpi_value" else "baseline", cell, slot, day)
    if cell < 1 or slot < 1 or _opaque(key) != opaque:
        return None
    return key


# Fact IDs: a kind prefix and an opaque URL-safe form of the cell, slot and day, read back or refused.
