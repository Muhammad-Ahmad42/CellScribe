from collections.abc import Mapping, Sequence
from datetime import UTC, date, datetime
from decimal import Decimal
from typing import Any
from uuid import UUID

from cellscribe.core.ids import uuid7
from cellscribe.modules.agent.links import strip_links
from cellscribe.modules.ai.service import Fact, Packet, check_text
from cellscribe.modules.delivery.packs.calc import KpiResult

MODEL_AUTHOR = {"kind": "model", "name": "CellScribe", "user_id": None}
PRECISION = 1


def shown(value: Decimal, unit: str, precision: int = PRECISION) -> str:
    return f"{value.quantize(Decimal(1).scaleb(-precision))}{unit}"


def _facts(found: KpiResult) -> list[dict[str, Any]]:
    unit = "%" if found.rule.unit == "%" else ""
    values = {"threshold": found.rule.threshold, "result": found.result, "gap": found.gap}
    rows = []
    for name, value in values.items():
        if value is not None:
            number, each_unit = (str(abs(value)), "") if name == "gap" else (str(value), unit)
            rows.append({"key": f"kpi.{found.rule.slot}.{name}", "value": number, "unit": each_unit})
    return rows


def _sentence(found: KpiResult) -> str:
    rule, unit = found.rule, "%" if found.rule.unit == "%" else ""
    if found.result is None or found.gap is None:
        return f"{rule.name} could not be reported: {(found.reason or '').lower()}."
    result = shown(Decimal(str(found.result)), unit)
    limit = shown(Decimal(str(rule.threshold)), unit)
    gap = shown(Decimal(str(abs(found.gap))), "")
    side = "above" if found.status == "meets" else "below"
    tail = "" if unit else f" (values in {rule.unit})"
    return f"{rule.name} was {result} against the {limit} threshold, {gap} points {side} it{tail}."


def _phrase(first: date, last: date) -> str:
    if (last - first).days == 6:
        return f"Week {first.isocalendar().week}"
    return "The period"


def build_cover(
    results: Sequence[KpiResult], first: date, last: date
) -> tuple[dict[str, Any], dict[str, Any]]:
    facts = [row for each in results for row in _facts(each)]
    identifiers = [_phrase(first, last), *(each.rule.name for each in results)]
    dates = [first.isoformat(), last.isoformat()]
    text = f"{_phrase(first, last)} ({first.isoformat()} to {last.isoformat()}). " + " ".join(
        _sentence(each) for each in results
    )
    pack = {"facts": facts, "identifiers": identifiers, "dates": dates}
    checked = check_text(text, packet_of(pack))
    missing = [f"{each.rule.name}; {(each.reason or '').lower()}" for each in results if each.result is None]
    cover = {
        "id": str(uuid7()),
        "text": text,
        "written_by": MODEL_AUTHOR,
        "written_at": datetime.now(UTC).isoformat(),
        "check": {"matched": checked.matched, "total": checked.total, "mismatches": []},
        "data_used": [f"Daily KPI values, {first.isoformat()} to {last.isoformat()}"],
        "not_checked": missing,
        "version": 1,
    }
    return pack, cover


def packet_of(pack: Mapping[str, Any]) -> Packet:
    facts = tuple(
        Fact(
            key=each["key"],
            kind="kpi_value",
            value=Decimal(each["value"]),
            unit=each["unit"],
            precision=PRECISION,
        )
        for each in pack["facts"]
    )
    return Packet(facts=facts, identifiers=tuple(pack["identifiers"]), dates=tuple(pack["dates"]))


def check_edit(text: str, pack: Mapping[str, Any]) -> tuple[str, dict[str, Any]]:
    packet = packet_of(pack)
    result = check_text(strip_links(text, ()), packet, hold=True)
    rows = []
    for each in result.mismatches:
        fact = packet.fact(each.fact_key) if each.fact_key else None
        rows.append(
            {"figure": each.figure, "source_value": None if fact is None else shown(fact.value, fact.unit)}
        )
    return result.clean_text, {"matched": result.matched, "total": result.total, "mismatches": rows}


def author_of(user: UUID, name: str) -> dict[str, Any]:
    return {"kind": "person", "name": name, "user_id": str(user)}


# The cover note: a fixed template written from the pack's facts, its number check, and a person's edit.
