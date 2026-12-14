from dataclasses import dataclass

from cellscribe.modules.analysis.engine.constants import (
    BAND_SPREAD,
    BAND_Z,
    DETECT_Z,
    MAD_SCALE,
    MIN_BASELINE_DAYS,
    MIN_RELATIVE_GAP,
)


@dataclass(frozen=True)
class Normal:
    median: float | None
    p10: float | None
    p90: float | None
    mad: float | None
    days_used: int


@dataclass(frozen=True)
class Detection:
    z: float | None
    gap: float | None
    reach: float
    not_enough_data: bool


def bad_part(gap: float, better: str) -> float:
    return -gap if better == "higher" else gap


def alarm_only(value: float, better: str, alarm_at: float | None) -> Detection | None:
    if alarm_at is None:
        return None
    breached = value < alarm_at if better == "higher" else value > alarm_at
    return Detection(None, None, abs(value - alarm_at), True) if breached else None


def outside_band(value: float, normal: Normal, better: str) -> bool:
    if normal.p10 is None or normal.p90 is None:
        return False
    return value < normal.p10 if better == "higher" else value > normal.p90


def detect(value: float | None, normal: Normal, better: str, alarm_at: float | None) -> Detection | None:
    if value is None:
        return None
    if normal.median is None or normal.days_used < MIN_BASELINE_DAYS:
        return alarm_only(value, better, alarm_at)
    gap = value - normal.median
    bad = bad_part(gap, better)
    if bad <= 0 or abs(gap) < MIN_RELATIVE_GAP * abs(normal.median):
        return None
    if normal.mad is not None and normal.mad > 0:
        z = bad / (MAD_SCALE * normal.mad)
        return Detection(z, gap, abs(gap), False) if z >= DETECT_Z else None
    return Detection(BAND_Z, gap, abs(gap), False) if outside_band(value, normal, better) else None


def deviation_z(gap: float | None, low: float | None, high: float | None, better: str) -> float:
    if gap is None:
        return 0.0
    bad = bad_part(gap, better)
    if low is None or high is None or high <= low:
        return BAND_Z if bad > 0 else 0.0
    return max(0.0, bad / ((high - low) / BAND_SPREAD))


# Detection: the robust z from the median and MAD, the band when MAD is 0, the alarm below the minimum days.
