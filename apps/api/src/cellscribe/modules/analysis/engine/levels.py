from collections.abc import Mapping

from cellscribe.modules.analysis.engine.constants import LEVEL_RELATIVE, LEVEL_Z
from cellscribe.modules.analysis.engine.rules import Reading

LEVELS = ("high", "normal", "low")


def level_of(reading: Reading) -> str | None:
    if reading.value is None or reading.median is None:
        return None
    gap = reading.value - reading.median
    room = LEVEL_Z * reading.spread if reading.spread else LEVEL_RELATIVE * abs(reading.median)
    if gap > room:
        return "high"
    return "low" if gap < -room else "normal"


def levels_of(readings: Mapping[str, Reading]) -> dict[str, str]:
    found: dict[str, str] = {}
    for code, reading in readings.items():
        level = level_of(reading)
        if level is not None:
            found[code] = level
    return found


# The High, Normal or Low level of a KPI against its own normal: two spreads out, or 5 percent without one.
