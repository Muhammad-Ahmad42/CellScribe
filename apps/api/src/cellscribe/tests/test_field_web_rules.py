from datetime import UTC, datetime, timedelta
from uuid import UUID, uuid4

import pytest

from cellscribe.core.problems import ProblemError
from cellscribe.modules.field.web import geometry
from cellscribe.modules.field.web.net_reads import CellPlace
from cellscribe.modules.field.web.proposals import MAX_POINTS, point_id, propose
from cellscribe.modules.field.web.session_pages import decode_cursor, encode_cursor
from cellscribe.modules.field.web.session_validation import point_results

NOW = datetime(2026, 11, 18, 5, 0, tzinfo=UTC)


def cell(number: int, azimuth: int | None, lat: float | None = 24.7) -> CellPlace:
    return CellPlace(number, f"NR_{number}", "n78", number, 225, azimuth, uuid4(), "0412", lat, 46.66)


def test_proposed_points_are_one_at_the_site_and_one_per_sector_with_stable_ids() -> None:
    change = uuid4()
    found = propose(change, [cell(1, 0), cell(2, 120), cell(3, None)])
    assert [p.name for p in found] == ["At the site", "Sector 1", "Sector 2"]
    assert found[0].id == point_id(change, "site")
    assert propose(change, [cell(1, 0)])[1].id == point_id(change, "cell:1")
    assert geometry.metres_between((found[0].lat, found[0].lon), (found[1].lat, found[1].lon)) > 190


def test_cells_without_a_place_propose_nothing_and_the_list_is_capped() -> None:
    assert propose(uuid4(), [cell(1, 0, lat=None)]) == []
    assert len(propose(uuid4(), [cell(n, 10 * n) for n in range(1, 40)])) == MAX_POINTS


def test_a_track_is_thinned_to_ten_metres_and_capped_at_two_thousand_points() -> None:
    steps = [(24.7 + n * 0.00001, 46.66, NOW + timedelta(seconds=n)) for n in range(5000)]
    line = geometry.simplified(steps)
    assert (line[0], line[-1]) == (steps[0], steps[-1])
    assert len(line) <= geometry.MAX_POINTS
    assert len(line) < len(steps)
    assert geometry.length_m(steps) > 500
    assert geometry.simplified([]) == []


def test_a_cursor_round_trips_and_a_bad_one_is_refused() -> None:
    marker = uuid4()
    assert decode_cursor(encode_cursor(NOW, marker)) == (NOW, marker)
    assert decode_cursor(None) is None
    with pytest.raises(ProblemError):
        decode_cursor("not-a-cursor")


def test_point_results_join_the_two_sessions_by_point_and_test() -> None:
    before, after, point = uuid4(), uuid4(), uuid4()
    rows: list[tuple[object, ...]] = [
        (before, point, "download", 50.0, "Mbps", "Point 1"),
        (after, point, "download", 70.0, "Mbps", "Point 1"),
        (after, point, "latency", 30.0, "ms", "Point 1"),
    ]
    lines = point_results(rows, after, before, "after")
    by_test: dict[str, dict[str, object]] = {str(line["test"]): line for line in lines}
    assert (
        by_test["download"]["before"],
        by_test["download"]["after"],
        by_test["download"]["difference"],
    ) == (
        50.0,
        70.0,
        20.0,
    )
    assert (by_test["latency"]["before"], by_test["latency"]["difference"]) == (None, None)
    assert isinstance(point, UUID)


# Rules of the field web side that need no database: proposed points, the track, cursors and joins.
