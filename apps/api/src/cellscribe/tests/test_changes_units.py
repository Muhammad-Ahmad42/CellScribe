from datetime import date
from uuid import uuid4

from cellscribe.modules.changes import stats
from cellscribe.modules.changes.compare import classify, pooled
from cellscribe.modules.changes.testpoints import propose
from cellscribe.modules.changes.verdict import confidence_of, counts_of, verdict_of
from cellscribe.modules.changes.verification_schemas import VerificationKpi
from cellscribe.modules.network.service import CellPlace
from cellscribe.modules.network.squares import group_level
from cellscribe.modules.network.trend import read, reason_for, slope, weekly
from cellscribe.modules.normalisation.analysis_types import SeriesPoint
from cellscribe.modules.normalisation.catalogue_schemas import KpiSetting
from cellscribe.modules.normalisation.lookups import SlotValue


def setting(better: str = "higher", agg: str = "ratio", counters: bool = True) -> KpiSetting:
    return KpiSetting.model_validate(
        {
            "slot": 1,
            "code": "rrc_setup_sr",
            "name": "RRC setup",
            "unit": "%",
            "better": better,
            "agg": agg,
            "weight_slot": None,
            "has_counters": counters,
            "target": None,
            "alarm_at": None,
            "version": 1,
        }
    )


def kpi(role: str, result: str) -> VerificationKpi:
    return VerificationKpi.model_validate(
        {
            "kpi": {"code": f"k_{role}_{result}", "name": "K", "unit": "%", "better": "higher"},
            "kind": "rate",
            "role": role,
            "before": 1.0,
            "after": 2.0,
            "difference": 1.0,
            "difference_unit": "points",
            "test": "two_proportion",
            "p_value": 0.01,
            "samples": {"before": 500, "after": 500, "unit": "attempts"},
            "result": result,
        }
    )


def test_two_proportion_finds_a_clear_rise_and_no_change() -> None:
    assert (stats.two_proportion(850, 1000, 980, 1000) or 1) < 0.001
    same = stats.two_proportion(500, 1000, 500, 1000)
    assert same is not None
    assert same > 0.99
    assert stats.two_proportion(0, 0, 5, 10) is None


def test_mann_whitney_separates_two_windows() -> None:
    low = stats.mann_whitney([1.0, 2.0, 3.0, 2.5, 1.5], [9.0, 8.0, 10.0, 9.5, 8.5])
    assert low is not None
    assert low < 0.05
    tie = stats.mann_whitney([1.0, 1.0, 1.0], [1.0, 1.0, 1.0])
    assert tie == 1.0
    assert stats.mann_whitney([], [1.0]) is None


def test_classify_reads_direction_and_tolerance() -> None:
    higher, lower = setting("higher"), setting("lower")
    assert classify(higher, 80.0, 90.0, True) == "improved"
    assert classify(lower, 80.0, 90.0, True) == "worse_beyond_tolerance"
    assert classify(higher, 100.0, 97.0, True) == "worse_within_tolerance"
    assert classify(higher, 100.0, 90.0, False) == "held"
    assert classify(higher, None, 90.0, True) == "not_enough_data"


def test_pooled_rate_is_a_ratio_of_sums() -> None:
    grid = {
        date(2026, 11, 1): {1: SlotValue(None, 90.0, 100.0), 2: SlotValue(None, 10.0, 100.0)},
        date(2026, 11, 2): {1: SlotValue(None, 80.0, 100.0)},
    }
    value, samples = pooled(setting(), grid, [date(2026, 11, 1), date(2026, 11, 2)], None)
    assert (round(value or 0, 2), samples) == (60.0, 300)
    one, _ = pooled(setting(), grid, [date(2026, 11, 1)], [2])
    assert one == 10.0


def test_the_verdict_needs_the_target_better_and_no_guard_beyond_tolerance() -> None:
    assert verdict_of([kpi("target", "improved"), kpi("guard", "held")]) == "pass"
    assert verdict_of([kpi("target", "improved"), kpi("guard", "worse_beyond_tolerance")]) == "fail"
    assert verdict_of([kpi("target", "held")]) == "fail"
    assert verdict_of([kpi("target", "not_enough_data"), kpi("guard", "held")]) == "not_enough_data"
    assert verdict_of([kpi("guard", "held"), kpi("guard", "improved")]) == "pass"
    assert verdict_of([]) == "not_enough_data"
    counts = counts_of([kpi("target", "improved"), kpi("guard", "worse_within_tolerance")])
    assert (counts.kpis, counts.guards, counts.guards_within_tolerance) == (2, 1, 1)
    sure = confidence_of([kpi("target", "improved")], 6, 6)
    assert sure is not None
    assert (sure.pct, sure.word) == (100, "High")
    assert confidence_of([kpi("target", "not_enough_data")], 6, 6) is None


def test_test_points_sit_at_the_site_and_along_each_sector() -> None:
    site = uuid4()
    places = [
        CellPlace(1, "A_1", site, "0001", 24.7, 46.6, 0),
        CellPlace(2, "A_2", site, "0001", 24.7, 46.6, 90),
        CellPlace(3, "B_1", None, None, None, None, None),
        CellPlace(4, "A_4", site, "0001", 24.7, 46.6, None),
    ]
    found = propose(uuid4(), places)
    assert [each.name for each in found.data] == ["Point 1", "Point 2", "Point 3"]
    assert found.data[0].lat == 24.7
    assert found.data[1].lat > 24.7
    assert found.data[2].lon > 46.6
    assert found.not_enough is not None
    assert found.not_enough.cells_without_place == 2
    assert propose(uuid4(), places[:2]).not_enough is None


def test_trend_weeks_slope_and_reasons() -> None:
    last = date(2026, 11, 30)
    points = [
        SeriesPoint(date.fromordinal(last.toordinal() - back), 100.0 - back / 7 * 2, None, None, None)
        for back in range(55, -1, -1)
    ]
    weeks = weekly(points, last)
    assert len(weeks) == 8
    assert weeks[-1].value is not None
    assert (slope(weeks) or 0) > 1.5
    found = read(points, last)
    assert found.last_data_on == last
    assert reason_for(found, last) == "not_near_limit"
    assert reason_for(read([], last), last) == "no_recent_data"
    thin = read([SeriesPoint(last, 5.0, None, None, None)], last)
    assert reason_for(thin, last) == "not_enough_history"


def test_group_levels_follow_the_share_below_normal() -> None:
    assert [group_level(0, 10), group_level(1, 100), group_level(10, 100), group_level(50, 100)] == [
        0,
        1,
        2,
        3,
    ]


# Unit tests of the change verdict rules, the tests, test points, trend arithmetic and heatmap levels.
