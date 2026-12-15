from collections.abc import Mapping, Sequence
from dataclasses import dataclass
from uuid import UUID

from cellscribe.modules.analysis.engine.constants import (
    CAUSES_KEPT,
    FIRED_BASE,
    FIRED_FULL_Z,
    FIRED_SPAN,
    PARTIAL_BASE,
    PARTIAL_MIN,
    PARTIAL_SPAN,
)
from cellscribe.modules.analysis.engine.rules import Check, Reading, Rule, evaluate


@dataclass(frozen=True)
class SignatureView:
    id: UUID
    family: str
    code: str
    name: str
    rule: Rule


@dataclass(frozen=True)
class CauseCandidate:
    signature_id: UUID | None
    family: str
    code: str
    probability: float
    evidence: dict[str, object]


def probability(met: int, total: int, z: float) -> float | None:
    if total == 0 or met == 0:
        return None
    share = met / total
    if met == total:
        return round(FIRED_BASE + FIRED_SPAN * min(1.0, z / FIRED_FULL_Z), 2)
    if share >= PARTIAL_MIN:
        return round(PARTIAL_BASE + PARTIAL_SPAN * share, 2)
    return None


def evidence_of(signature: SignatureView, checks: Sequence[Check]) -> dict[str, object]:
    return {
        "signature": signature.code,
        "met": sum(1 for each in checks if each.met),
        "total": len(checks),
        "conditions": [
            {
                "kpi": each.condition.kpi,
                "op": each.condition.op,
                "kind": "vs_normal" if each.condition.versus_normal else "value",
                "limit": each.condition.limit,
                "actual": each.actual,
                "met": each.met,
            }
            for each in checks
        ],
    }


def cause_code(signature: SignatureView, by_family: Mapping[str, Sequence[str]]) -> str | None:
    known = by_family.get(signature.family, ())
    if signature.rule.cause in known:
        return signature.rule.cause
    return known[0] if known else None


def candidates_for(
    kpi_code: str,
    z: float,
    signatures: Sequence[SignatureView],
    readings: Mapping[str, Reading],
    by_family: Mapping[str, Sequence[str]],
) -> list[CauseCandidate]:
    found: dict[str, CauseCandidate] = {}
    for signature in signatures:
        if kpi_code not in {each.kpi for each in signature.rule.conditions}:
            continue
        checks = evaluate(signature.rule, readings)
        met = sum(1 for each in checks if each.met)
        chance, code = probability(met, len(checks), z), cause_code(signature, by_family)
        if chance is None or code is None:
            continue
        best = found.get(code)
        if best is None or chance > best.probability:
            found[code] = CauseCandidate(
                signature.id, signature.family, code, chance, evidence_of(signature, checks)
            )
    return sorted(found.values(), key=lambda each: (-each.probability, each.code))


def kept(items: Sequence[CauseCandidate]) -> list[CauseCandidate]:
    return list(items[:CAUSES_KEPT])


# Likely causes from fault signatures: the probability from the conditions met, the top three.
