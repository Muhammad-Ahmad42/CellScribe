from datetime import date

from cellscribe.modules.delivery.packs.calc import KpiRule, drags, judge, per_cell
from cellscribe.modules.delivery.packs.cover import build_cover, check_edit
from cellscribe.modules.delivery.packs.view import state_of

HIGHER = KpiRule(1, "availability", "Cell availability", "%", "higher", "mean", 99.0)
LOWER = KpiRule(2, "call_drop_rate", "Call drop rate", "%", "lower", "mean", 1.0)


def test_a_kpi_below_its_threshold_has_a_negative_gap_and_a_lower_one_flips() -> None:
    cells = per_cell({1: [98.0, 98.4], 2: [99.0], 3: [97.0]}, "mean")
    found = judge(HIGHER, cells, 2, 2)
    assert (found.status, found.result, found.gap) == ("below", 98.1, -0.9)
    drop = judge(LOWER, per_cell({1: [0.5], 2: [0.7]}, "mean"), 1, 1)
    assert (drop.status, drop.gap) == ("meets", 0.4)


def test_too_few_days_gives_no_result_and_a_reason_never_zero() -> None:
    found = judge(HIGHER, per_cell({1: [98.0]}, "mean"), 1, 7)
    assert found.result is None
    assert found.gap is None
    assert found.status == "not_enough_data"
    assert found.reason == "Too few days of data in the period"


def test_drag_lists_only_cells_on_the_wrong_side_of_the_average_worst_first() -> None:
    cells = {1: 90.0, 2: 98.0, 3: 99.0, 4: 99.0}
    found = drags(HIGHER, cells)
    assert [each.cell_id for each in found] == [1]
    assert found[0].drag == 1.63


def test_the_cover_note_is_written_from_the_facts_and_every_figure_matches() -> None:
    kpis = [
        judge(HIGHER, {1: 98.4}, 7, 7),
        judge(LOWER, {1: 0.7}, 7, 7),
        judge(KpiRule(3, "handover", "Handover success rate", "%", "higher", "mean", 98.0), {}, 0, 7),
    ]
    pack, cover = build_cover(kpis, date(2026, 11, 10), date(2026, 11, 16))
    assert cover["check"]["matched"] == cover["check"]["total"] >= 4
    assert "98.4%" in cover["text"]
    assert cover["not_checked"]
    clean, check = check_edit("Availability was 98.4% and call drops 5.5%.", pack)
    assert "5.5%" not in clean
    assert check["mismatches"][0]["figure"] == "5.5%"


def test_pack_state_follows_the_report_and_its_latest_approval() -> None:
    assert state_of("generating", None) == "generating"
    assert state_of("built", None) == "draft"
    assert state_of("waiting_for_approval", None) == "waiting"
    assert state_of("sent", None) == "sent"
    assert state_of("failed", None) == "failed"


# Unit tests of the pack's arithmetic, its cover note and its state names.
