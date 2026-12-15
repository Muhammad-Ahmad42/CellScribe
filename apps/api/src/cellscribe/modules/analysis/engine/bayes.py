import math
from collections import defaultdict
from collections.abc import Iterable, Mapping
from dataclasses import dataclass, field

from cellscribe.modules.analysis.engine.constants import (
    EVIDENCE_KEPT,
    EVIDENCE_MIN,
    MODEL_MIN_CAUSES,
    MODEL_MIN_LABELS,
    MODEL_MIN_PER_CAUSE,
    MODEL_SMOOTHING,
)
from cellscribe.modules.analysis.engine.levels import LEVELS

Counts = dict[str, dict[str, dict[str, int]]]
Sample = tuple[str, Mapping[str, str]]


@dataclass(frozen=True)
class Reason:
    kpi: str
    level: str
    weight: float


@dataclass(frozen=True)
class Model:
    labels: int = 0
    classes: dict[str, int] = field(default_factory=dict)
    features: Counts = field(default_factory=dict)

    def as_json(self) -> dict[str, object]:
        return {"labels": self.labels, "classes": self.classes, "features": self.features}


def train(samples: Iterable[Sample]) -> Model:
    classes: dict[str, int] = defaultdict(int)
    features: Counts = defaultdict(lambda: defaultdict(lambda: defaultdict(int)))
    total = 0
    for cause, levels in samples:
        total += 1
        classes[cause] += 1
        for kpi, level in levels.items():
            if level in LEVELS:
                features[cause][kpi][level] += 1
    return Model(total, dict(classes), {c: {k: dict(v) for k, v in f.items()} for c, f in features.items()})


def from_json(raw: object) -> Model:
    if not isinstance(raw, dict):
        return Model()
    classes, features = raw.get("classes"), raw.get("features")
    if not isinstance(classes, dict) or not isinstance(features, dict):
        return Model()
    labels = raw.get("labels")
    return Model(labels if isinstance(labels, int) else sum(classes.values()), classes, features)


def eligible(model: Model) -> list[str]:
    return sorted(code for code, count in model.classes.items() if count >= MODEL_MIN_PER_CAUSE)


def is_ready(model: Model) -> bool:
    return model.labels >= MODEL_MIN_LABELS and len(eligible(model)) >= MODEL_MIN_CAUSES


def _level_chance(counts: Mapping[str, int]) -> Mapping[str, float]:
    total = sum(counts.get(each, 0) for each in LEVELS) + MODEL_SMOOTHING * len(LEVELS)
    return {each: (counts.get(each, 0) + MODEL_SMOOTHING) / total for each in LEVELS}


def _log_score(model: Model, cause: str, levels: Mapping[str, str], kept: int) -> float:
    prior = (model.classes[cause] + MODEL_SMOOTHING) / (model.labels + MODEL_SMOOTHING * kept)
    score = math.log(prior)
    for kpi, level in levels.items():
        score += math.log(_level_chance(model.features.get(cause, {}).get(kpi, {}))[level])
    return score


def posterior(model: Model, levels: Mapping[str, str]) -> dict[str, float]:
    causes = eligible(model)
    if not causes:
        return {}
    scores = {each: _log_score(model, each, levels, len(causes)) for each in causes}
    top = max(scores.values())
    weights = {each: math.exp(score - top) for each, score in scores.items()}
    whole = sum(weights.values())
    return {each: weight / whole for each, weight in weights.items()}


def _rest(model: Model, cause: str, kpi: str) -> dict[str, int]:
    pooled: dict[str, int] = dict.fromkeys(LEVELS, 0)
    for other in eligible(model):
        if other != cause:
            for level, count in model.features.get(other, {}).get(kpi, {}).items():
                pooled[level] = pooled.get(level, 0) + count
    return pooled


def explain(model: Model, cause: str, levels: Mapping[str, str]) -> tuple[list[Reason], list[Reason]]:
    found: list[Reason] = []
    for kpi, level in levels.items():
        own = _level_chance(model.features.get(cause, {}).get(kpi, {}))[level]
        rest = _level_chance(_rest(model, cause, kpi))[level]
        found.append(Reason(kpi, level, math.log(own / rest)))
    ordered = sorted(found, key=lambda each: (-abs(each.weight), each.kpi))
    support = [each for each in ordered if each.weight >= EVIDENCE_MIN][:EVIDENCE_KEPT]
    against = [each for each in ordered if each.weight <= -EVIDENCE_MIN][:EVIDENCE_KEPT]
    return support, against


# Naive Bayes in plain Python: KPI level counts per cause, a smoothed posterior and its evidence.
