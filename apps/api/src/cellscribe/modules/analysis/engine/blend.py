from collections.abc import Mapping, Sequence

from cellscribe.modules.analysis.engine.bayes import Model, Reason, explain, is_ready, posterior
from cellscribe.modules.analysis.engine.causes import CauseCandidate
from cellscribe.modules.analysis.engine.constants import CAUSES_KEPT, MODEL_WEIGHT, PARTIAL_BASE


def _reasons(items: Sequence[Reason]) -> list[dict[str, object]]:
    return [{"kpi": each.kpi, "level": each.level} for each in items]


def _model_evidence(model: Model, code: str, chance: float, levels: Mapping[str, str]) -> dict[str, object]:
    support, against = explain(model, code, levels)
    return {
        "labels": model.classes.get(code, 0),
        "chance": round(chance, 2),
        "for": _reasons(support),
        "against": _reasons(against),
    }


def _joined(
    rule: CauseCandidate | None, code: str, chance: float, model: Model, levels: Mapping[str, str]
) -> tuple[float, dict[str, object]]:
    seen = _model_evidence(model, code, chance, levels)
    if rule is None:
        line = f"Learned from {model.classes.get(code, 0)} engineer decisions on this cause"
        return round(MODEL_WEIGHT * chance, 2), {"line": line, "model": seen}
    return round((1 - MODEL_WEIGHT) * rule.probability + MODEL_WEIGHT * chance, 2), {
        **rule.evidence,
        "model": seen,
    }


def blend(
    found: Sequence[CauseCandidate],
    model: Model,
    levels: Mapping[str, str],
    family_of: Mapping[str, str],
) -> list[CauseCandidate]:
    if not is_ready(model) or not levels:
        return list(found)
    chances = posterior(model, levels)
    by_code = {each.code: each for each in found}
    merged: dict[str, CauseCandidate] = {each.code: each for each in found if each.code not in chances}
    for code, chance in chances.items():
        rule = by_code.get(code)
        family = rule.family if rule is not None else family_of.get(code)
        if family is None:
            continue
        probability, evidence = _joined(rule, code, chance, model, levels)
        if rule is None and probability < PARTIAL_BASE:
            continue
        merged[code] = CauseCandidate(
            rule.signature_id if rule is not None else None, family, code, probability, evidence
        )
    ordered = sorted(merged.values(), key=lambda each: (-each.probability, each.code))
    return ordered[:CAUSES_KEPT]


# Rules plus the cause model: a cause both agree on is averaged, a cause only the model backs needs a floor.
