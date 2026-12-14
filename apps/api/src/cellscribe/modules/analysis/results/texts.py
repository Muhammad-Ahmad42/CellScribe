from collections.abc import Mapping
from datetime import date
from typing import Any

from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.authz.registry import required_roles_text
from cellscribe.modules.analysis.results.schemas import Action, WithheldAction

HIGH_AT = 0.75
MEDIUM_AT = 0.45
NO_VALUE = "No value was reported for this day"
NO_COUNTS = "Counts are not available until a day has been analysed"
NOT_COUNTED_HERE = "Not counted for this KPI"
TOO_FEW_DAYS = "Too few days of data to work out a normal"
NO_SEVERITY_REASON = "Ranked by impact"
ACTIONS: tuple[Action, ...] = ("accept", "reject")


def humanise(code: str) -> str:
    return code.replace("_", " ").capitalize()


def family_name(code: str) -> str:
    return humanise(code)


def confidence_pct(probability: float) -> int:
    return max(0, min(100, round(probability * 100)))


def confidence_word(probability: float) -> str:
    if probability >= HIGH_AT:
        return "High"
    return "Medium" if probability >= MEDIUM_AT else "Low"


def severity_text(code: str | None) -> str:
    return NO_SEVERITY_REASON if not code else humanise(code)


def short_day(day: date) -> str:
    return f"{day.day} {day:%b}"


def episode_name(kpi_name: str, started_on: date) -> str:
    return f"{kpi_name} · since {short_day(started_on)}"


def group_name(family: str | None, sites: int, stored: str) -> str:
    return stored if family is None else f"{family_name(family)} drop · {sites} sites"


def withheld(held: bool, current: bool) -> tuple[list[Action], list[WithheldAction]]:
    if held and current:
        return list(ACTIONS), []
    if not held:
        roles = list(required_roles_text(Capability.ISSUES_LABEL))
        reason = "Labelling a cause needs the " + " or ".join(roles) + " role."
        return [], [
            WithheldAction(action=a, code="missing_capability", reason=reason, required_roles=roles)
            for a in ACTIONS
        ]
    reason = "A newer run replaced this one, so it can no longer be labelled."
    return [], [
        WithheldAction(action=a, code="superseded", reason=reason, required_roles=[]) for a in ACTIONS
    ]


def _need(rule_text: str) -> str:
    return rule_text[:1].lower() + rule_text[1:]


def condition_line(name: str, actual: object, unit: str, versus: bool, rule_text: str) -> str:
    if not isinstance(actual, int | float):
        return f"{name} had no value; the signature needs {_need(rule_text)}"
    noun = "points" if unit == "%" else unit
    value = round(float(actual), 2)
    shown = f"{value:+g} {noun} from normal" if versus else f"{value:g}{'' if unit == '%' else ' '}{unit}"
    return f"{name} was {shown}; the signature needs {_need(rule_text)}"


def cause_line(evidence: Mapping[str, Any], name: str) -> str:
    stored, met, total = evidence.get("line"), evidence.get("met"), evidence.get("total")
    if isinstance(stored, str) and stored:
        return stored
    if isinstance(met, int) and isinstance(total, int) and total > 0:
        return f"{met} of {total} signature conditions met"
    return f"Likely {name}"


# The display text of the results: family names, confidence words, episode names and withheld actions.
