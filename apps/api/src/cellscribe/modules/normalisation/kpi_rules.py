from collections.abc import Collection
from dataclasses import fields

from cellscribe.core.problems import FieldError
from cellscribe.modules.normalisation.catalogue_repository import DefinitionRow

PERCENT_RANGE = "Use a value from 0 to 100"
NEED_WEIGHT = "Choose the KPI that weights this rate"
UNKNOWN_WEIGHT = "Choose a KPI from the catalogue"
BETTER_SIDE = {
    "higher": "The alarm level must be at or below the target, since higher is better",
    "lower": "The alarm level must be at or above the target, since lower is better",
}
FORMULA = ("agg", "weight_slot")
VALUES = tuple(each.name for each in fields(DefinitionRow))


def _range(new: DefinitionRow, touched: Collection[str]) -> list[FieldError]:
    if new.unit != "%":
        return []
    found = []
    for name in ("target", "alarm_at"):
        value = getattr(new, name)
        if name in touched and value is not None and not 0 <= value <= 100:
            found.append(FieldError(pointer=f"/{name}", detail=PERCENT_RANGE))
    return found


def _side(new: DefinitionRow, touched: Collection[str]) -> list[FieldError]:
    if not {"target", "alarm_at", "better"} & set(touched):
        return []
    if new.target is None or new.alarm_at is None:
        return []
    worse = new.alarm_at > new.target if new.better == "higher" else new.alarm_at < new.target
    return [FieldError(pointer="/alarm_at", detail=BETTER_SIDE[new.better])] if worse else []


def _weight(new: DefinitionRow, touched: Collection[str], live: frozenset[int]) -> list[FieldError]:
    weight = new.weight_slot
    if "weight_slot" in touched and weight is not None and (weight == new.slot or weight not in live):
        return [FieldError(pointer="/weight_slot", detail=UNKNOWN_WEIGHT)]
    needs = bool(set(FORMULA) & set(touched)) and new.agg == "ratio" and not new.has_counters
    if needs and weight is None:
        return [FieldError(pointer="/weight_slot", detail=NEED_WEIGHT)]
    return []


def check_setting(new: DefinitionRow, touched: Collection[str], live: frozenset[int]) -> list[FieldError]:
    return _range(new, touched) + _side(new, touched) + _weight(new, touched, live)


def formula_changed(old: DefinitionRow, new: DefinitionRow) -> bool:
    return any(getattr(old, name) != getattr(new, name) for name in FORMULA)


# P73's rules for one KPI's limits and formula parts, each failure with the contract's field pointer.
