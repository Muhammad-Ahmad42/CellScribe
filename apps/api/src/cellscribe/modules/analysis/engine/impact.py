from dataclasses import dataclass

from cellscribe.modules.analysis.texts import MISSING_COUNTERS, NO_USERS, NOT_COUNTED
from cellscribe.modules.normalisation.analysis_types import KpiImpact
from cellscribe.modules.normalisation.service import SlotValue


@dataclass(frozen=True)
class Counts:
    failed: int | None = None
    failed_missing: str | None = None
    attempts: int | None = None
    attempts_missing: str | None = None
    users: int | None = None
    users_missing: str | None = None


def weight(agg: str, weight_slot: int | None, reading: SlotValue, by_slot: dict[int, SlotValue]) -> float:
    if agg != "ratio":
        return 1.0
    if reading.den is not None and reading.den > 0:
        return float(reading.den)
    if weight_slot is not None:
        other = by_slot.get(weight_slot)
        if other is not None and other.val is not None and other.val > 0:
            return float(other.val)
    return 1.0


def score(reach: float, factor: float) -> float:
    return abs(reach) * factor


def whole(value: float) -> int:
    return max(0, round(value))


def attempt_counts(unit: str, better: str, reading: SlotValue) -> Counts:
    if reading.num is None or reading.den is None:
        return Counts(
            failed_missing=MISSING_COUNTERS,
            attempts_missing=MISSING_COUNTERS,
            users_missing=NOT_COUNTED,
        )
    failed = reading.den - reading.num if unit == "failed" and better == "higher" else reading.num
    return Counts(failed=whole(failed), attempts=whole(reading.den), users_missing=NOT_COUNTED)


def users_counts(users: SlotValue | None) -> Counts:
    if users is None or users.val is None:
        return Counts(failed_missing=NOT_COUNTED, attempts_missing=NOT_COUNTED, users_missing=NO_USERS)
    return Counts(failed_missing=NOT_COUNTED, attempts_missing=NOT_COUNTED, users=whole(users.val))


def counts(
    impact: KpiImpact | None, better: str, reading: SlotValue, by_slot: dict[int, SlotValue]
) -> Counts:
    if impact is None or impact.impact_unit is None:
        return Counts(failed_missing=NOT_COUNTED, attempts_missing=NOT_COUNTED, users_missing=NOT_COUNTED)
    if impact.impact_unit == "users":
        return users_counts(None if impact.users_slot is None else by_slot.get(impact.users_slot))
    return attempt_counts(impact.impact_unit, better, reading)


# Impact: the weight of a gap, the score that ranks issues, and the counts people see.
