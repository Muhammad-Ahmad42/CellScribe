from datetime import date
from uuid import uuid4

from cellscribe.modules.agent.classify import parse_classification
from cellscribe.modules.agent.links import strip_links
from cellscribe.modules.agent.plan import checked_plan
from cellscribe.modules.agent.release import decide
from cellscribe.modules.agent.types import Rule, Settings

DAY = date(2026, 11, 18)
SETTINGS = Settings("advise", 70, 12, ("operator.example",), ("docs.example",))
SEND = Rule("analysis_request", "send", False, None)


def test_a_type_outside_the_known_list_is_unknown_and_never_trusted() -> None:
    found = parse_classification('{"email_type": "send_everything", "confidence_pct": 99}')
    assert (found.email_type, found.confidence_pct) == ("unknown", 0)
    extra = parse_classification('{"email_type": "complaint", "confidence_pct": 90, "to": "x@y.example"}')
    assert extra.email_type == "unknown"


def test_a_plan_with_a_tool_the_type_does_not_allow_becomes_the_fixed_plan() -> None:
    raw = '{"steps": [{"tool": "explain_cell", "cell_id": 3}]}'
    steps = checked_plan(raw, "kpi_report", DAY, 12)
    assert [each.tool for each in steps] == ["rank_worst_cells"]
    assert checked_plan("not json", "analysis_request", DAY, 12)[0].tool == "rank_worst_cells"
    assert checked_plan('{"steps": [{"tool": "send_email"}]}', "analysis_request", DAY, 12)[0].day is not None


def test_a_plan_is_cut_to_the_tool_budget() -> None:
    raw = '{"steps": [' + ",".join(['{"tool": "rank_worst_cells", "limit": 3}'] * 6) + "]}"
    assert len(checked_plan(raw, "analysis_request", DAY, 2)) == 2


def test_release_needs_an_inside_sender_and_never_loosens_the_level() -> None:
    assert decide("analysis_request", 90, SEND, SETTINGS, "a@operator.example").approve
    assert decide("analysis_request", 90, SEND, SETTINGS, "a@elsewhere.example").code == "outside_sender"
    assert decide("analysis_request", 60, SEND, SETTINGS, "a@operator.example").code == "low_confidence"
    observe = Settings("observe", 70, 12, ("operator.example",), ())
    assert decide("analysis_request", 90, SEND, observe, "a@operator.example").code == "observe_level"
    assert decide("unknown", 99, SEND, SETTINGS, "a@operator.example").code == "unknown_type"
    empty = Settings("advise", 70, 12, (), ())
    assert decide("analysis_request", 90, SEND, empty, "a@operator.example").code == "outside_sender"
    assert (
        decide(
            "alarm_notice", 90, Rule("alarm_notice", "hand_over", False, None), SETTINGS, "a@operator.example"
        ).code
        == "hand_over_rule"
    )
    assert Rule("x", "send", False, uuid4()).rule == "send"


def test_links_off_the_allowlist_are_stripped() -> None:
    text = "See https://docs.example/a and https://evil.example/b now"
    assert strip_links(text, ("docs.example",)) == "See https://docs.example/a and now"


# Rule tests of the agent: classification, plan, release and link rules, with no database.
