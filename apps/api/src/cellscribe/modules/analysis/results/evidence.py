from collections.abc import Mapping, Sequence
from datetime import date
from typing import Any

from sqlalchemy import RowMapping
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.analysis.results import rules, texts
from cellscribe.modules.analysis.results.issue_schemas import (
    Condition,
    Evidence,
    EvidenceSource,
    SignatureMatch,
)
from cellscribe.modules.analysis.results.signature_repository import Counts
from cellscribe.modules.normalisation import service as normalisation
from cellscribe.modules.normalisation.service import FactKey, FactSource, KpiSetting


def _keys(items: Sequence[Mapping[str, Any]], issue_day: date) -> list[FactKey]:
    found: list[FactKey] = []
    for item in items:
        for fact in item.get("facts") or []:
            day = date.fromisoformat(fact["day"]) if fact.get("day") else issue_day
            found.append(FactKey(fact["kind"], int(fact["cell_id"]), int(fact["slot"]), day))
    return found


async def _sources(session: AsyncSession, keys: list[FactKey]) -> dict[tuple[date, int, int], FactSource]:
    found: dict[tuple[date, int, int], FactSource] = {}
    for day in sorted({each.day for each in keys}):
        wanted = [each for each in keys if each.day == day]
        part = await normalisation.fact_sources(
            session, day, sorted({e.cell_id for e in wanted}), sorted({e.slot for e in wanted})
        )
        found.update({(day, cell, slot): source for (cell, slot), source in part.items()})
    return found


def condition_items(
    evidence: Mapping[str, Any], by_code: Mapping[str, KpiSetting], cell_id: int
) -> list[dict[str, Any]]:
    found: list[dict[str, Any]] = []
    for each in evidence.get("conditions") or []:
        code = each.get("kpi") if isinstance(each, dict) else None
        kpi = by_code.get(code) if isinstance(code, str) else None
        limit = each.get("limit") if kpi else None
        if kpi is None or each.get("op") not in rules.WORDS or not isinstance(limit, int | float):
            continue
        versus = each.get("kind") == "vs_normal"
        cond = rules.Cond(
            kpi.code, each["op"], None if versus else float(limit), float(limit) if versus else None
        )
        line = texts.condition_line(
            kpi.name, each.get("actual"), kpi.unit, versus, rules.condition_text(cond, kpi.unit)
        )
        side = "for" if each.get("met") else "against"
        found.append(
            {
                "side": side,
                "text": line,
                "facts": [{"kind": "kpi_value", "cell_id": cell_id, "slot": kpi.slot}],
            }
        )
    return found


async def build_evidence(
    session: AsyncSession, evidence: Mapping[str, Any], issue_day: date
) -> list[Evidence]:
    items = [each for each in evidence.get("items") or [] if isinstance(each, dict)]
    sources = await _sources(session, _keys(items, issue_day))
    found: list[Evidence] = []
    for item in items:
        listed = [
            EvidenceSource(
                fact_id=normalisation.fact_id(key),
                file=source.file_name,
                first_row=source.file_row,
                row_count=1,
            )
            for key in _keys([item], issue_day)
            if key.kind == "kpi_value" and (source := sources.get((key.day, key.cell_id, key.slot)))
        ]
        if listed and item.get("side") in ("for", "against") and item.get("text"):
            found.append(Evidence(side=item["side"], text=str(item["text"]), sources=listed))
    return found


async def build_signature(
    session: AsyncSession,
    row: RowMapping,
    issue: RowMapping,
    by_code: Mapping[str, KpiSetting],
    fired: tuple[Counts | None, Mapping[str, bool]],
) -> SignatureMatch | None:
    counts, met_override = fired
    conds = rules.conditions(row["rule"])
    if not conds:
        return None
    slots = [by_code[c.kpi].slot for c in conds if c.kpi in by_code]
    values = await normalisation.day_values(session, issue["day"], slots, [issue["cell_id"]]) if slots else []
    taken = values[0].slots if values else {}
    shown: list[Condition] = []
    for cond in conds:
        kpi = by_code.get(cond.kpi)
        value = taken[kpi.slot].val if kpi and kpi.slot in taken else None
        normal = issue["baseline"] if kpi and kpi.slot == issue["slot"] else None
        met = met_override.get(cond.kpi, rules.is_met(cond, value, normal))
        shown.append(
            Condition(
                kpi_name=kpi.name if kpi else texts.humanise(cond.kpi),
                condition=rules.condition_text(cond, kpi.unit if kpi else "-"),
                value=value,
                unit=kpi.unit if kpi else "-",
                met=met,
            )
        )
    return SignatureMatch(
        id=row["id"],
        family=texts.family_name(row["family"]),
        name=row["name"],
        fired_cells_today=counts.today if counts else 0,
        fired_90d=counts.total if counts else 0,
        conditions=shown,
    )


# The evidence lines of an issue with their file rows, and the fault signature that fired with its conditions.
