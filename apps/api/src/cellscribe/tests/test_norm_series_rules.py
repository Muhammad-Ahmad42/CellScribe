from datetime import date, timedelta

import pytest

from cellscribe.core.problems import ProblemError
from cellscribe.modules.normalisation.series.points import missing_code, point_of
from cellscribe.modules.normalisation.series.repository import Band, DayRow
from cellscribe.modules.normalisation.series.rules import SeriesQuery, check_query

DAY = date(2026, 11, 17)


def refused(first: date, last: date, grain: str = "day") -> list[str]:
    with pytest.raises(ProblemError) as caught:
        check_query(SeriesQuery(1, "k", first, last, grain))
    return [each.pointer for each in caught.value.errors or []]


def test_norm_series_a_first_day_after_the_last_is_refused() -> None:
    assert refused(DAY, DAY - timedelta(days=1)) == ["/from"]


def test_norm_series_367_days_are_too_long_and_366_are_not() -> None:
    assert refused(DAY, DAY + timedelta(days=366)) == ["/to"]
    check_query(SeriesQuery(1, "k", DAY, DAY + timedelta(days=365), "day"))


def test_norm_series_the_hour_grain_is_refused_with_the_other_errors() -> None:
    assert refused(DAY, DAY, "hour") == ["/grain"]
    assert refused(DAY, DAY - timedelta(days=1), "hour") == ["/grain", "/from"]


def test_norm_series_a_missing_value_is_never_zero() -> None:
    assert missing_code(DayRow(None, False, 1)) == "zero_division"
    assert missing_code(DayRow(None, False, 2)) == "nil"
    assert missing_code(DayRow(None, True, 3)) == "outage"
    assert missing_code(DayRow(None, False, None)) is None
    assert missing_code(DayRow(0.0, False, None)) is None
    assert point_of(DAY, None, None).value is None
    assert point_of(DAY, DayRow(0.0, False, None), None).value == 0.0


def test_norm_series_the_band_is_the_stored_one_for_every_point() -> None:
    point = point_of(DAY, DayRow(5.0, False, None), Band(28, 5.0, 4.0, 6.0))
    assert (point.low, point.high) == (4.0, 6.0)


# The series' unit rules: its 422s, missing codes and band.
