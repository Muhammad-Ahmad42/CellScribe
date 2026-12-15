from types import SimpleNamespace
from typing import Any, cast
from uuid import uuid4

import pytest

from cellscribe.modules.analysis.engine.bayes import (
    Model,
    eligible,
    explain,
    from_json,
    is_ready,
    posterior,
    train,
)
from cellscribe.modules.analysis.engine.blend import blend
from cellscribe.modules.analysis.engine.causes import CauseCandidate
from cellscribe.modules.analysis.engine.levels import level_of, levels_of
from cellscribe.modules.analysis.engine.rules import Reading
from cellscribe.modules.analysis.results.model_evidence import model_items, with_items

LOW_RRC = {"rrc": "low", "prb": "normal"}
HIGH_PRB = {"rrc": "normal", "prb": "high"}


def labelled(cause: str, levels: dict[str, str], count: int) -> list[tuple[str, dict[str, str]]]:
    return [(cause, levels)] * count


def ready_model() -> Model:
    return train([*labelled("transport", LOW_RRC, 20), *labelled("congestion", HIGH_PRB, 20)])


def test_levels_use_the_spread_when_there_is_one() -> None:
    assert level_of(Reading(90.0, 98.0, 2.0)) == "low"
    assert level_of(Reading(99.0, 98.0, 2.0)) == "normal"
    assert level_of(Reading(105.0, 98.0, 2.0)) == "high"


def test_levels_fall_back_to_five_percent_of_the_median_and_skip_missing_readings() -> None:
    assert level_of(Reading(90.0, 100.0)) == "low"
    assert level_of(Reading(103.0, 100.0)) == "normal"
    assert level_of(Reading(None, 100.0)) is None
    assert levels_of({"a": Reading(None, None), "b": Reading(120.0, 100.0)}) == {"b": "high"}


def test_a_model_needs_enough_labels_and_two_causes() -> None:
    assert not is_ready(Model())
    assert not is_ready(train(labelled("transport", LOW_RRC, 40)))
    assert not is_ready(train([*labelled("transport", LOW_RRC, 29), *labelled("congestion", HIGH_PRB, 1)]))
    assert is_ready(ready_model())


def test_a_cause_with_too_few_labels_is_not_eligible() -> None:
    model = train([*labelled("transport", LOW_RRC, 30), *labelled("power", HIGH_PRB, 2)])
    assert eligible(model) == ["transport"]


def test_the_posterior_follows_the_levels_and_sums_to_one() -> None:
    chances = posterior(ready_model(), LOW_RRC)
    assert chances["transport"] > 0.9
    assert sum(chances.values()) == pytest.approx(1.0)
    assert posterior(ready_model(), HIGH_PRB)["congestion"] > 0.9


def test_evidence_names_the_levels_for_and_against() -> None:
    support, against = explain(ready_model(), "transport", {"rrc": "low", "prb": "high"})
    assert [(each.kpi, each.level) for each in support] == [("rrc", "low")]
    assert [(each.kpi, each.level) for each in against] == [("prb", "high")]


def test_the_model_survives_a_round_trip_through_json() -> None:
    model = ready_model()
    again = from_json(model.as_json())
    assert again == model
    assert from_json("nonsense") == Model()
    assert from_json({"classes": [], "features": {}}) == Model()


def rule(code: str, chance: float) -> CauseCandidate:
    return CauseCandidate(uuid4(), "transport", code, chance, {"signature": "s", "met": 2, "total": 2})


def test_rules_stay_the_answer_until_the_model_is_ready() -> None:
    found = [rule("transport", 0.8)]
    assert (
        blend(found, train(labelled("transport", LOW_RRC, 5)), LOW_RRC, {"transport": "transport"}) == found
    )


def test_a_ready_model_averages_with_the_rules_and_adds_evidence() -> None:
    found = [rule("transport", 0.6)]
    family = {"transport": "transport", "congestion": "capacity"}
    merged = blend(found, ready_model(), LOW_RRC, family)
    top = merged[0]
    assert top.code == "transport"
    assert top.signature_id == found[0].signature_id
    assert top.probability == pytest.approx(0.5 * 0.6 + 0.5 * 1.0, abs=0.02)
    seen = top.evidence["model"]
    assert isinstance(seen, dict)
    assert {"kpi": "rrc", "level": "low"} in seen["for"]
    assert seen["against"] == []
    assert top.evidence["met"] == 2


def test_a_cause_only_the_model_backs_has_no_signature_and_a_floor() -> None:
    family = {"transport": "transport", "congestion": "capacity"}
    merged = blend([], ready_model(), HIGH_PRB, family)
    assert [each.code for each in merged] == ["congestion"]
    assert merged[0].signature_id is None
    assert merged[0].family == "capacity"
    assert "20 engineer decisions" in str(merged[0].evidence["line"])
    assert blend([], ready_model(), {"rrc": "normal", "prb": "normal"}, {}) == []


def test_a_rule_cause_the_model_never_saw_keeps_its_rule_probability() -> None:
    found = [rule("power", 0.7)]
    merged = blend(found, ready_model(), LOW_RRC, {"transport": "transport"})
    assert {each.code: each.probability for each in merged}["power"] == 0.7


KPIS = {"rrc": SimpleNamespace(name="RRC setup", slot=3), "prb": SimpleNamespace(name="PRB use", slot=4)}


def test_model_evidence_becomes_for_and_against_lines_with_their_facts() -> None:
    seen = {"for": [{"kpi": "rrc", "level": "low"}], "against": [{"kpi": "prb", "level": "high"}]}
    items = model_items(seen, cast(Any, KPIS), 9)
    assert [each["side"] for each in items] == ["for", "against"]
    assert "RRC setup is low against its normal" in items[0]["text"]
    assert items[1]["facts"] == [{"kind": "kpi_value", "cell_id": 9, "slot": 4}]
    assert model_items({"for": [{"kpi": "gone", "level": "low"}]}, cast(Any, KPIS), 9) == []
    assert model_items(None, cast(Any, KPIS), 9) == []


def test_stored_items_are_kept_and_the_model_lines_follow_them() -> None:
    stored = {
        "items": [{"side": "for", "text": "x", "facts": []}],
        "model": {"for": [{"kpi": "rrc", "level": "low"}]},
    }
    joined = with_items(stored, cast(Any, KPIS), 9)
    assert joined["items"][0]["text"] == "x"
    assert len(joined["items"]) == 2


# B162: levels, the Naive Bayes counts and posterior, the evidence and the blend with the rules.
