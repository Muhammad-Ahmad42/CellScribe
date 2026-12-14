import hashlib
import re
from datetime import date
from decimal import Decimal

from cellscribe.modules.agent.plan import Step
from cellscribe.modules.ai.service import Fact, Packet
from cellscribe.modules.analysis import service as analysis


def slug(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "_", name.lower()).strip("_")[:40]


def _fact(key: str, value: float, unit: str, scope: str, period: str) -> Fact:
    return Fact(
        key=key[:128],
        kind="kpi_value",
        value=Decimal(str(round(value, 2))),
        unit=unit,
        precision=2,
        scope=scope,
        period=period,
    )


def worst_facts(day: date, cells: list[analysis.WorstCell]) -> list[Fact]:
    found: list[Fact] = []
    for each in cells:
        prefix, period = f"worst.{each.rank}.{slug(each.kpi_name)}", day.isoformat()
        if each.value is not None:
            found.append(_fact(f"{prefix}.value", each.value, each.unit, each.cell_name, period))
        if each.normal is not None:
            found.append(_fact(f"{prefix}.normal", each.normal, each.unit, each.cell_name, period))
    return found


def explained_facts(found: analysis.CellExplained | None) -> list[Fact]:
    if found is None:
        return []
    facts: list[Fact] = []
    for number, issue in enumerate(found.issues, start=1):
        scope = found.cell_name
        if issue.value is not None:
            key = f"cell.{found.cell_id}.{number}.{slug(issue.kpi_name)}.value"
            facts.append(_fact(key, issue.value, issue.unit, scope, found.day.isoformat()))
        if issue.normal is not None:
            key = f"cell.{found.cell_id}.{number}.{slug(issue.kpi_name)}.normal"
            facts.append(_fact(key, issue.normal, issue.unit, scope, found.day.isoformat()))
    return facts


def trend_facts(step: Step, points: list[analysis.TrendPoint]) -> list[Fact]:
    scope = f"cell {step.cell_id} slot {step.slot}"
    prefix = f"trend.{step.cell_id}.{step.slot}"
    return [
        _fact(f"{prefix}.{each.day.isoformat()}", each.value, "", scope, each.day.isoformat())
        for each in points
        if each.value is not None
    ]


def build_packet(facts: list[Fact]) -> Packet:
    unique = tuple({each.key: each for each in facts}.values())
    digest = hashlib.sha256("|".join(f"{f.key}={f.value}{f.unit}" for f in unique).encode()).hexdigest()
    names = tuple(sorted({each.scope for each in unique if each.scope}))
    days = tuple(sorted({each.period for each in unique if each.period}))
    return Packet(facts=unique, identifiers=names, dates=days, data_used=("analysis",), hash=digest)


# Turns tool results into facts (code-written figures) and the packet the model's words are checked against.
