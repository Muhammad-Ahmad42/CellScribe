import math
import re
from collections.abc import Mapping
from dataclasses import dataclass
from typing import Literal

Op = Literal["lt", "lte", "gt", "gte"]
OPS: tuple[Op, ...] = ("lt", "lte", "gt", "gte")
CODE = re.compile(r"^[a-z0-9]+(?:_[a-z0-9]+)*$")
MAX_CONDITIONS = 8
RULE_KEYS = frozenset({"all", "cause"})
CONDITION_KEYS = frozenset({"kpi", "op", "value", "vs_normal"})


class RuleError(ValueError):
    def __init__(self, pointer: str, detail: str) -> None:
        super().__init__(detail)
        self.pointer = pointer
        self.detail = detail


@dataclass(frozen=True)
class Condition:
    kpi: str
    op: Op
    limit: float
    versus_normal: bool


@dataclass(frozen=True)
class Rule:
    conditions: tuple[Condition, ...]
    cause: str | None


@dataclass(frozen=True)
class Reading:
    value: float | None
    median: float | None
    spread: float | None = None


@dataclass(frozen=True)
class Check:
    condition: Condition
    actual: float | None
    met: bool


def _number(raw: object, pointer: str) -> float:
    if isinstance(raw, bool) or not isinstance(raw, int | float) or not math.isfinite(raw):
        raise RuleError(pointer, "must be a finite number")
    return float(raw)


def parse_condition(raw: object, pointer: str) -> Condition:
    if not isinstance(raw, dict) or not set(raw) <= CONDITION_KEYS:
        raise RuleError(pointer, "must hold only kpi, op and value or vs_normal")
    kpi, op = raw.get("kpi"), raw.get("op")
    if not isinstance(kpi, str) or not CODE.fullmatch(kpi):
        raise RuleError(f"{pointer}/kpi", "must be a KPI code")
    if op not in OPS:
        raise RuleError(f"{pointer}/op", "must be lt, lte, gt or gte")
    if ("value" in raw) == ("vs_normal" in raw):
        raise RuleError(pointer, "needs exactly one of value and vs_normal")
    key = "value" if "value" in raw else "vs_normal"
    return Condition(kpi, op, _number(raw[key], f"{pointer}/{key}"), key == "vs_normal")


def parse_rule(raw: object) -> Rule:
    if not isinstance(raw, dict) or not set(raw) <= RULE_KEYS or "all" not in raw:
        raise RuleError("", "must hold all and, at most, cause")
    items = raw["all"]
    if not isinstance(items, list) or not 1 <= len(items) <= MAX_CONDITIONS:
        raise RuleError("/all", f"must list 1 to {MAX_CONDITIONS} conditions")
    cause = raw.get("cause")
    if cause is not None and (not isinstance(cause, str) or not CODE.fullmatch(cause)):
        raise RuleError("/cause", "must be a cause code")
    conditions = tuple(parse_condition(item, f"/all/{place}") for place, item in enumerate(items))
    return Rule(conditions, cause)


def holds(condition: Condition, reading: Reading | None) -> tuple[float | None, bool]:
    if reading is None or reading.value is None:
        return None, False
    if condition.versus_normal:
        if reading.median is None:
            return None, False
        actual = reading.value - reading.median
    else:
        actual = reading.value
    compare = {
        "lt": actual < condition.limit,
        "lte": actual <= condition.limit,
        "gt": actual > condition.limit,
        "gte": actual >= condition.limit,
    }
    return actual, compare[condition.op]


def evaluate(rule: Rule, readings: Mapping[str, Reading]) -> list[Check]:
    checks = []
    for condition in rule.conditions:
        actual, met = holds(condition, readings.get(condition.kpi))
        checks.append(Check(condition, actual, met))
    return checks


def condition_text(condition: Condition, unit: str) -> str:
    limit = f"{condition.limit:g}"
    if condition.versus_normal:
        return _versus_text(condition, unit)
    word = {"lt": "Below", "lte": "At most", "gt": "Above", "gte": "At least"}[condition.op]
    return f"{word} {limit}{unit if unit == '%' else ' ' + unit}"


def _versus_text(condition: Condition, unit: str) -> str:
    below = condition.op in ("lt", "lte")
    if condition.limit == 0:
        return "Below normal" if below else "Above normal"
    size = f"{abs(condition.limit):g}"
    measure = "points" if unit == "%" else unit
    side = "below" if condition.limit < 0 else "above"
    return f"More than {size} {measure} {side} normal"


# The closed rule grammar of a fault signature: all of some conditions on KPI codes, and how they are met.
