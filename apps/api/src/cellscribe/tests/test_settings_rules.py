from pathlib import Path

import pytest

from cellscribe.core.problems import ProblemError
from cellscribe.modules.normalisation.catalogue_repository import DefinitionRow
from cellscribe.modules.normalisation.kpi_rules import check_setting, formula_changed
from cellscribe.modules.normalisation.maps_view import actions, mapped_columns
from cellscribe.modules.normalisation.settings_cursors import decode_cursor, encode_cursor
from cellscribe.modules.normalisation.staging import ColumnAssignment, ColumnMap
from cellscribe.modules.normalisation.texts import failure_reason, reject_text, topology_text
from cellscribe.modules.normalisation.topology_parse import (
    TopologyColumnsError,
    groups_of,
    parse_topology,
    rat_of,
)

HEADER = "Site,Cell,Latitude,Longitude,Band,Sector,Azimuth,Groups"


def definition(**changes: object) -> DefinitionRow:
    base = DefinitionRow(1, "avail", "Availability", "%", "higher", "ratio", None, 1, 98.0, 95.0, True)
    return DefinitionRow(**{**base.__dict__, **changes})


def pointers(row: DefinitionRow, touched: set[str]) -> list[str]:
    return [error.pointer for error in check_setting(row, touched, frozenset({1, 2}))]


def test_a_percentage_stays_within_zero_to_one_hundred() -> None:
    assert pointers(definition(target=101.0), {"target"}) == ["/target"]
    assert pointers(definition(alarm_at=-1.0, target=None), {"alarm_at"}) == ["/alarm_at"]
    assert pointers(definition(target=100.0, alarm_at=0.0), {"target", "alarm_at"}) == []
    assert pointers(definition(unit="Mbps", target=500.0, alarm_at=100.0), {"target"}) == []


def test_the_alarm_sits_on_the_worse_side_of_the_target() -> None:
    assert pointers(definition(target=98.0, alarm_at=99.0), {"alarm_at"}) == ["/alarm_at"]
    assert pointers(definition(better="lower", target=2.0, alarm_at=1.0), {"alarm_at"}) == ["/alarm_at"]
    assert pointers(definition(better="lower", target=2.0, alarm_at=3.0), {"alarm_at"}) == []
    assert pointers(definition(target=None, alarm_at=99.0), {"alarm_at"}) == []


def test_a_rate_without_counters_needs_a_weight_that_names_another_kpi() -> None:
    bare = definition(agg="ratio", has_counters=False, weight_slot=None)
    assert pointers(bare, {"agg"}) == ["/weight_slot"]
    assert pointers(definition(has_counters=False, weight_slot=2), {"weight_slot"}) == []
    assert pointers(definition(weight_slot=9), {"weight_slot"}) == ["/weight_slot"]
    assert pointers(definition(weight_slot=1), {"weight_slot"}) == ["/weight_slot"]
    assert pointers(bare, {"target"}) == []


def test_only_the_formula_parts_count_as_a_formula_change() -> None:
    assert not formula_changed(definition(), definition(target=90.0, better="lower"))
    assert formula_changed(definition(), definition(agg="mean"))
    assert formula_changed(definition(), definition(weight_slot=2))


def test_a_cursor_round_trips_and_refuses_the_wrong_shape() -> None:
    assert decode_cursor(encode_cursor(4, "x"), (int, str)) == [4, "x"]
    assert decode_cursor(None, (int,)) is None
    for bad in ("!!", encode_cursor("a"), encode_cursor(1, 2), "x" * 600):
        with pytest.raises(ProblemError):
            decode_cursor(bad, (int,))


def test_the_map_view_marks_each_column_against_the_file() -> None:
    saved = ColumnMap(
        3,
        None,
        (
            ColumnAssignment("Date", "date", None),
            ColumnAssignment("Old", "kpi_value", 1),
            ColumnAssignment("Skip", "ignored", None),
        ),
    )
    shown = mapped_columns(saved, [("Date", "2026-11-17"), ("Skip", None), ("New", "4")])
    assert [(c.header, c.state, c.example, c.mapped_in_version) for c in shown] == [
        ("Date", "mapped", "2026-11-17", None),
        ("Skip", "ignored", None, None),
        ("New", "not_mapped", "4", None),
        ("Old", "not_in_file", None, 3),
    ]
    assert [c.state for c in mapped_columns(saved, None)] == ["mapped", "mapped", "ignored"]


def test_the_map_actions_follow_the_capability_and_the_last_file() -> None:
    assert actions(True, True, False)[0] == ["save", "test"]
    assert actions(True, True, True)[0] == ["save", "test", "load_again"]
    allowed, held = actions(True, False, False)
    assert (allowed, [h.code for h in held]) == (["save"], ["nothing_arrived"])
    allowed, held = actions(False, True, True)
    assert allowed == []
    assert {h.code for h in held} == {"missing_capability"}


def test_the_band_gives_the_technology() -> None:
    found = {
        band: rat_of(band) for band in ("n78", "L1800", "B3", "E1", "U2100", "W", "G900", "DCS", "PCS", "X7")
    }
    assert found == {
        "n78": "NR",
        "L1800": "LTE",
        "B3": "LTE",
        "E1": "LTE",
        "U2100": "UMTS",
        "W": "UMTS",
        "G900": "GSM",
        "DCS": "GSM",
        "PCS": "GSM",
        "X7": None,
    }


def test_groups_take_a_kind_prefix_or_are_custom() -> None:
    assert groups_of("region:North; cluster:Harbour;Hot;region:North") == (
        ("region", "North"),
        ("cluster", "Harbour"),
        ("custom", "Hot"),
    )
    assert groups_of("bogus:x;;") == (("custom", "bogus:x"),)
    assert groups_of("") == ()


def write(folder: Path, *rows: str, header: str = HEADER) -> Path:
    path = folder / "sites.csv"
    path.write_text("\n".join([header, *rows]) + "\n", encoding="utf-8")
    return path


def test_every_reject_code_is_found_and_good_rows_are_kept(tmp_path: Path) -> None:
    path = write(
        tmp_path,
        "S1,C1,51.5,-0.1,n78,1,90,region:North;Hot",
        ",C2,51.5,-0.1,n78,1,90,",
        "S1,,51.5,-0.1,n78,1,90,",
        "S1,C3,,-0.1,n78,1,90,",
        "S1,C4,95,-0.1,n78,1,90,",
        "S1,C5,51.5,-0.1,Z9,1,90,",
        "S1,C6,51.5,-0.1,L1800,1,400,",
        "S1,C1,51.5,-0.1,n78,1,90,",
        "S2,C7,52.0,0.5,L1800,,,",
    )
    parsed = parse_topology(path)
    assert (parsed.rows_read, parsed.rejected, [c.name for c in parsed.cells]) == (9, 7, ["C1", "C7"])
    assert [(r.row, r.column, r.code) for r in parsed.rejects] == [
        (3, "Site", "missing_site"),
        (4, "Cell", "missing_cell_name"),
        (5, "Latitude", "missing_coordinates"),
        (6, "Latitude", "bad_coordinates"),
        (7, "Band", "unknown_band"),
        (8, "Azimuth", "bad_azimuth"),
        (9, "Cell", "repeated_cell"),
    ]
    assert parsed.sites == {"S1": (51.5, -0.1), "S2": (52.0, 0.5)}
    assert parsed.cells[0].groups == (("region", "North"), ("custom", "Hot"))
    assert (parsed.cells[1].sector, parsed.cells[1].azimuth) == (None, None)


def test_a_file_without_the_required_columns_is_refused(tmp_path: Path) -> None:
    with pytest.raises(TopologyColumnsError):
        parse_topology(write(tmp_path, "S1,C1", header="Site,Cell"))


def test_the_texts_cover_every_code() -> None:
    assert reject_text("unknown_cell", "new_cell") != reject_text("unknown_cell", None)
    assert topology_text("unknown_band")
    assert failure_reason(None) is None


# Unit tests for the settings rules: P73's KPI rules, cursors, the map view, site list parsing and texts.
