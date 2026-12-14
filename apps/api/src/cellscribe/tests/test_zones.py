from datetime import UTC, date, datetime
from zoneinfo import ZoneInfo

import pytest

from cellscribe.core.zones import day_start, local_day

KARACHI = ZoneInfo("Asia/Karachi")
LONDON = ZoneInfo("Europe/London")


def test_a_day_starts_at_local_midnight_in_utc() -> None:
    assert day_start(date(2026, 11, 18), KARACHI) == datetime(2026, 11, 17, 19, 0, tzinfo=UTC)


def test_a_day_that_starts_summer_time_keeps_its_local_midnight() -> None:
    assert day_start(date(2026, 3, 29), LONDON) == datetime(2026, 3, 29, 0, 0, tzinfo=UTC)
    assert day_start(date(2026, 3, 30), LONDON) == datetime(2026, 3, 29, 23, 0, tzinfo=UTC)


def test_a_moment_belongs_to_its_local_day() -> None:
    late = datetime(2026, 11, 17, 19, 30, tzinfo=UTC)
    assert local_day(late, KARACHI) == date(2026, 11, 18)
    assert local_day(late, ZoneInfo("UTC")) == date(2026, 11, 17)


def test_a_moment_without_a_zone_is_refused() -> None:
    with pytest.raises(ValueError, match="timezone-aware"):
        local_day(datetime(2026, 11, 17, 19, 30), KARACHI)


# Day bounds in a workspace's zone: local midnight in UTC, summer time and naive moments.
