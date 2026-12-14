from dataclasses import dataclass
from typing import Any

WORDS = {"lt": "Below", "lte": "At most", "gt": "Above", "gte": "At least"}
LOWER = ("lt", "lte")


@dataclass(frozen=True)
class Cond:
    kpi: str
    op: str
    value: float | None
    vs_normal: float | None


def conditions(rule: dict[str, Any]) -> list[Cond]:
    found: list[Cond] = []
    for each in rule.get("all") or []:
        if isinstance(each, dict) and isinstance(each.get("kpi"), str) and each.get("op") in WORDS:
            value, delta = each.get("value"), each.get("vs_normal")
            found.append(
                Cond(
                    each["kpi"],
                    each["op"],
                    float(value) if isinstance(value, int | float) else None,
                    float(delta) if isinstance(delta, int | float) else None,
                )
            )
    return found


def _number(value: float) -> str:
    return f"{value:g}"


def condition_text(cond: Cond, unit: str) -> str:
    if cond.vs_normal is not None:
        side = "below" if cond.op in LOWER else "above"
        noun = "points" if unit == "%" else unit
        return f"More than {_number(abs(cond.vs_normal))} {noun} {side} normal"
    shown = _number(cond.value or 0.0)
    return f"{WORDS[cond.op]} {shown}{'' if unit == '%' else ' '}{unit}"


def is_met(cond: Cond, value: float | None, normal: float | None) -> bool:
    if value is None:
        return False
    target = cond.value
    if cond.vs_normal is not None:
        if normal is None:
            return False
        value, target = value - normal, cond.vs_normal
    if target is None:
        return False
    return {"lt": value < target, "lte": value <= target, "gt": value > target, "gte": value >= target}[
        cond.op
    ]


# The closed rule grammar of a fault signature: its conditions, their text and whether a value meets one.
