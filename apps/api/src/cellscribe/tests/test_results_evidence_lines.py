from cellscribe.modules.analysis.results import texts
from cellscribe.modules.analysis.results.evidence import condition_items
from cellscribe.modules.normalisation.service import KpiSetting

DROP = KpiSetting.model_construct(slot=4, code="drop_rate", name="Drop rate", unit="%")
X2 = KpiSetting.model_construct(slot=9, code="x2_success", name="X2 success", unit="%")
BY_CODE = {"drop_rate": DROP, "x2_success": X2}

STORED = {
    "signature": "x2_degraded",
    "met": 1,
    "total": 2,
    "conditions": [
        {"kpi": "drop_rate", "op": "gt", "kind": "value", "limit": 2.0, "actual": 2.4, "met": True},
        {"kpi": "x2_success", "op": "lt", "kind": "vs_normal", "limit": -1.5, "actual": -0.6, "met": False},
        {"kpi": "unknown", "op": "gt", "kind": "value", "limit": 1.0, "actual": 3.0, "met": True},
    ],
}


def test_conditions_become_lines_for_and_against_with_the_issue_cell() -> None:
    items = condition_items(STORED, BY_CODE, 77)
    assert [each["side"] for each in items] == ["for", "against"]
    assert items[0]["text"] == "Drop rate was 2.4%; the signature needs above 2%"
    assert (
        items[1]["text"]
        == "X2 success was -0.6 points from normal; the signature needs more than 1.5 points below normal"
    )
    assert items[0]["facts"] == [{"kind": "kpi_value", "cell_id": 77, "slot": 4}]


def test_a_condition_without_a_value_reads_as_no_value() -> None:
    stored = {"conditions": [{"kpi": "drop_rate", "op": "gt", "kind": "value", "limit": 2, "actual": None}]}
    items = condition_items(stored, BY_CODE, 1)
    assert items[0] == {
        "side": "against",
        "text": "Drop rate had no value; the signature needs above 2%",
        "facts": [{"kind": "kpi_value", "cell_id": 1, "slot": 4}],
    }


def test_malformed_conditions_are_left_out() -> None:
    stored = {"conditions": ["text", {"kpi": "drop_rate", "op": "between", "limit": 1}, {"kpi": 4}]}
    assert condition_items(stored, BY_CODE, 1) == []
    assert condition_items({}, BY_CODE, 1) == []


def test_the_cause_line_prefers_a_stored_line_then_the_conditions_met() -> None:
    assert texts.cause_line({"line": "Shared with 22 cells"}, "X2 link degraded") == "Shared with 22 cells"
    assert texts.cause_line(STORED, "X2 link degraded") == "1 of 2 signature conditions met"
    assert texts.cause_line({}, "X2 link degraded") == "Likely X2 link degraded"


# Unit tests of the evidence lines getIssue derives from the conditions the engine stores on a cause.
