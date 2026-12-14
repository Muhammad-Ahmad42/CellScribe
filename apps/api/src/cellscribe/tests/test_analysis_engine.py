from datetime import date, timedelta
from uuid import uuid4

import pytest

from cellscribe.modules.analysis.engine import severity
from cellscribe.modules.analysis.engine.causes import SignatureView, candidates_for, kept
from cellscribe.modules.analysis.engine.compare import KpiView, compare
from cellscribe.modules.analysis.engine.detect import Normal, detect
from cellscribe.modules.analysis.engine.groups import GroupItem, fold
from cellscribe.modules.analysis.engine.impact import counts, weight
from cellscribe.modules.analysis.engine.lowest import lowest_in_days
from cellscribe.modules.analysis.engine.rules import Reading, RuleError, parse_rule
from cellscribe.modules.analysis.engine.scope import covers
from cellscribe.modules.analysis.schemas import RunScope
from cellscribe.modules.normalisation.analysis_types import Baseline, KpiImpact
from cellscribe.modules.normalisation.service import CellValues, SlotValue

DAY = date(2026, 11, 17)
NORMAL = Normal(median=98.0, p10=96.0, p90=99.5, mad=0.5, days_used=28)
KPI = KpiView(1, "rrc", "RRC setup", "%", "higher", "ratio", None, 97.0)


def test_analysis_robust_z_flags_a_large_bad_gap() -> None:
    found = detect(90.0, NORMAL, "higher", 97.0)
    assert found is not None
    assert found.z == pytest.approx(8 / (1.4826 * 0.5))
    assert found.gap == -8.0
    assert not found.not_enough_data


def test_analysis_a_good_direction_gap_is_not_an_issue() -> None:
    assert detect(100.0, NORMAL, "higher", 97.0) is None
    assert detect(95.0, NORMAL, "lower", None) is None


def test_analysis_mad_zero_falls_back_to_the_band() -> None:
    flat = Normal(98.0, 97.0, 99.0, 0.0, 28)
    assert detect(96.0, flat, "higher", None) is not None
    assert detect(97.5, flat, "higher", None) is None


def test_analysis_too_few_days_uses_the_alarm_only() -> None:
    young = Normal(98.0, 96.0, 99.5, 0.5, 5)
    found = detect(96.0, young, "higher", 97.0)
    assert found is not None
    assert found.not_enough_data
    assert found.z is None
    assert found.gap is None
    assert detect(98.0, young, "higher", 97.0) is None
    assert detect(50.0, young, "higher", None) is None


def test_analysis_a_missing_value_is_never_an_issue() -> None:
    assert detect(None, NORMAL, "higher", 97.0) is None


def test_analysis_impact_counts_never_turn_a_missing_counter_into_zero() -> None:
    impact = KpiImpact(1, "failed", "attempts", None, None)
    found = counts(impact, "higher", SlotValue(90.0, None, None), {})
    assert found.failed is None
    assert found.failed_missing
    assert found.attempts is None
    full = counts(impact, "higher", SlotValue(90.0, 90.0, 100.0), {})
    assert (full.failed, full.attempts, full.failed_missing) == (10, 100, None)


def test_analysis_lower_is_better_counts_the_numerator_as_failed() -> None:
    impact = KpiImpact(3, "drops", "calls", None, None)
    found = counts(impact, "lower", SlotValue(4.0, 4.0, 100.0), {})
    assert (found.failed, found.attempts) == (4, 100)


def test_analysis_users_unit_reads_the_users_slot_and_missing_stays_null() -> None:
    impact = KpiImpact(1, "users", None, "Users", 9)
    assert (
        counts(impact, "higher", SlotValue(1.0, None, None), {9: SlotValue(120.4, None, None)}).users == 120
    )
    assert counts(impact, "higher", SlotValue(1.0, None, None), {}).users is None


def test_analysis_the_weight_follows_the_aggregation() -> None:
    assert weight("ratio", None, SlotValue(1, 1, 500.0), {}) == 500.0
    assert weight("ratio", 7, SlotValue(1, None, None), {7: SlotValue(40.0, None, None)}) == 40.0
    assert weight("ratio", 7, SlotValue(1, None, None), {}) == 1.0
    assert weight("mean", None, SlotValue(1, 1, 500.0), {}) == 1.0


def cell(cell_id: int, value: float | None, den: float = 100.0) -> CellValues:
    return CellValues(cell_id, 0, {1: SlotValue(value, value, den)})


def baseline(cell_id: int) -> Baseline:
    return Baseline(cell_id, 1, DAY, 28, 98.0, 96.0, 99.5, 0.5)


def test_analysis_rank_orders_by_impact_then_cell() -> None:
    values = [cell(1, 90.0, 10.0), cell(2, 90.0, 500.0), cell(3, 98.0), cell(4, None)]
    found = compare(values, {(c, 1): baseline(c) for c in (1, 2, 3, 4)}, [KPI], {})
    assert [(each.cell_id, each.rank) for each in found] == [(2, 1), (1, 2)]


def test_analysis_outage_cells_are_left_out() -> None:
    down = CellValues(1, 1, {1: SlotValue(10.0, 10.0, 100.0)})
    assert compare([down], {(1, 1): baseline(1)}, [KPI], {}) == []


def test_analysis_severity_comes_from_z_then_rises_with_rank_and_length() -> None:
    assert severity.from_deviation(7.0) == ("critical", "extreme_deviation")
    assert severity.from_deviation(4.5)[0] == "major"
    assert severity.from_deviation(3.2) == ("minor", "moderate_deviation")
    assert severity.escalate("minor", "x", 20, 3, False) == ("major", "long_episode")
    assert severity.escalate("minor", "x", 4, 1, False) == ("major", "top_ranked")
    assert severity.escalate("minor", "alarm_only", 1, 9, True) == ("minor", "alarm_only")


def rule_of(*pairs: tuple[str, str, float]) -> dict[str, object]:
    return {"all": [{"kpi": k, "op": o, "value": v} for k, o, v in pairs]}


def test_analysis_the_rule_grammar_is_closed() -> None:
    assert len(parse_rule(rule_of(("rrc", "lt", 97))).conditions) == 1
    bad_rules: list[object] = [
        {},
        {"all": []},
        {"all": [{"kpi": "x", "op": "eq", "value": 1}]},
        {"all": [], "x": 1},
        {"all": [{"kpi": "x", "op": "lt", "value": 1, "vs_normal": 2}]},
    ]
    for bad in bad_rules:
        with pytest.raises(RuleError):
            parse_rule(bad)


def signature(*pairs: tuple[str, str, float]) -> SignatureView:
    return SignatureView(uuid4(), "mobility", "ho", "Handover", parse_rule({**rule_of(*pairs), "cause": "x"}))


def test_analysis_causes_scale_with_conditions_met_and_keep_three() -> None:
    sig = signature(("ho", "lt", 92), ("drop", "gt", 2))
    both = {"ho": Reading(90.0, 95.0), "drop": Reading(3.0, 1.0)}
    one = {"ho": Reading(90.0, 95.0), "drop": Reading(1.0, 1.0)}
    full = candidates_for("ho", 8.0, [sig], both, {"mobility": ["x"]})
    part = candidates_for("ho", 8.0, [sig], one, {"mobility": ["x"]})
    assert full[0].probability == 0.95
    assert part[0].probability < full[0].probability
    assert candidates_for("ho", 8.0, [sig], {"ho": Reading(99.0, 99.0)}, {"mobility": ["x"]}) == []
    assert candidates_for("other", 8.0, [sig], both, {"mobility": ["x"]}) == []
    many = full * 5
    assert len(kept(many)) == 3


def item(cell_id: int, key: str, site: str) -> GroupItem:
    return GroupItem(uuid4(), cell_id, site, 1, "major", 2.0, key, "mobility", DAY)


def test_analysis_groups_need_enough_cells_on_one_key() -> None:
    items = [item(each, "sig-a", f"s{each % 2}") for each in range(1, 7)] + [item(9, "sig-b", "s9")]
    found = fold(items)
    assert len(found) == 1
    assert found[0].cell_count == 6
    assert found[0].site_count == 2


def test_analysis_lowest_in_days_is_null_under_seven() -> None:
    prior = [(DAY - timedelta(days=n), 99.0) for n in range(1, 40)]
    assert lowest_in_days(DAY, 90.0, "higher", prior) == 39
    prior[2] = (prior[2][0], 80.0)
    assert lowest_in_days(DAY, 90.0, "higher", prior) is None
    assert lowest_in_days(DAY, 90.0, "higher", prior[:3]) is None


def test_analysis_scope_covers_by_cells_kpis_and_exclusions() -> None:
    whole = RunScope()
    assert whole.whole_day
    assert covers(whole, 5, 1)
    scoped = RunScope(cells_kind="list", cell_ids=(1, 2), excluded_cell_ids=(2,), kpi_slots=(1,))
    assert not scoped.whole_day
    assert covers(scoped, 1, 1)
    assert not covers(scoped, 2, 1)
    assert not covers(scoped, 1, 2)
    assert not covers(scoped, 3, 1)
    assert RunScope.from_json(scoped.to_json()) == scoped


# Unit tests of the analysis engine: detection, impact, rank, severity, rules, causes, groups and scope.
