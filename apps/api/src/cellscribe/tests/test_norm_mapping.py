from cellscribe.modules.normalisation.mapping import KpiInfo, MapProblem, check_map
from cellscribe.modules.normalisation.packs import match_pack
from cellscribe.modules.normalisation.staging import ColumnAssignment, TargetKind

KPIS = {
    1: KpiInfo("PSCell change success", "ratio", None),
    2: KpiInfo("DL throughput", "mean", None),
    3: KpiInfo("SgNB addition success", "ratio", 7),
}


def col(header: str, kind: TargetKind | None, slot: int | None = None) -> ColumnAssignment:
    return ColumnAssignment(header, kind, slot)


BASE = [col("Date", "date"), col("Cell", "cell")]


def test_a_good_map_has_no_problems() -> None:
    columns = [*BASE, col("R", "kpi_value", 1), col("S", "kpi_numerator", 1), col("A", "kpi_denominator", 1)]
    assert check_map(columns, KPIS) == []
    assert check_map([*BASE, col("T", "kpi_value", 2), col("Note", None), col("Site", "ignored")], KPIS) == []


def test_one_cell_and_one_date_point_at_the_columns() -> None:
    expected = [MapProblem("/columns", "Map one column to the cell name and one to the date")]
    assert check_map([col("Date", "date"), col("T", "kpi_value", 2)], KPIS) == expected
    assert check_map([*BASE, col("Cell2", "cell"), col("T", "kpi_value", 2)], KPIS) == expected
    assert check_map([*BASE, col("Date2", "date")], KPIS) == expected
    assert check_map([], KPIS) == expected


def test_a_target_once() -> None:
    columns = [*BASE, col("T1", "kpi_value", 2), col("T2", "kpi_value", 2), col("T3", "kpi_value", 2)]
    assert check_map(columns, KPIS) == [
        MapProblem("/columns/3/target", "DL throughput is already mapped to T1"),
        MapProblem("/columns/4/target", "DL throughput is already mapped to T1"),
    ]


def test_a_numerator_needs_its_denominator() -> None:
    lone = check_map([*BASE, col("R", "kpi_value", 3), col("S", "kpi_numerator", 3)], KPIS)
    assert lone == [MapProblem("/columns/3/target", "Map the denominator too, or neither")]
    other = check_map([*BASE, col("R", "kpi_value", 3), col("A", "kpi_denominator", 3)], KPIS)
    assert other == [MapProblem("/columns/3/target", "Map the numerator too, or neither")]


def test_a_rate_with_no_counters_needs_a_weight() -> None:
    columns = [*BASE, col("R", "kpi_value", 1), col("W", "kpi_value", 3)]
    assert check_map(columns, KPIS) == [
        MapProblem("/columns/2/target", "Choose the KPI that weights this rate")
    ]


def test_a_kpi_column_without_a_slot() -> None:
    problems = check_map([*BASE, col("R", "kpi_value", None)], KPIS)
    assert problems == [MapProblem("/columns/2/target", "Choose a KPI for this column")]


def test_problems_come_in_row_order() -> None:
    columns = [
        col("A", "kpi_numerator", 1),
        col("Date", "date"),
        *[col(f"T{i}", "kpi_value", 2) for i in range(11)],
    ]
    pointers = [p.pointer for p in check_map(columns, KPIS)]
    assert pointers[:3] == ["/columns", "/columns/0/target", "/columns/3/target"]
    assert pointers[-1] == "/columns/12/target"


def test_a_pack_is_found_from_headers_in_any_case() -> None:
    pack = match_pack(["x", "date", "CELL NAME", "call drops", "Call Attempts", "Call Drop Rate (%)"])
    assert pack is not None
    assert (pack.code, pack.rat) == ("huawei_nr_daily", "NR")


def test_no_pack_without_cell_date_or_a_kpi() -> None:
    assert match_pack(["Date", "Cell Name"]) is None
    assert match_pack(["Cell Name", "Call Drops"]) is None
    assert match_pack(["Date", "Call Drops"]) is None
    assert match_pack(["DATE_ID", "NE_NAME", "PSCELL_CHG_SR"]) is None
    assert match_pack([]) is None


def test_the_pack_columns_name_known_kpis_only() -> None:
    pack = match_pack(["Date", "Cell Name", "Call Drops"])
    assert pack is not None
    codes = {kpi.code for kpi in pack.kpis}
    assert {c.kpi for c in pack.columns if c.kpi} <= codes
    assert len(pack.present(["Date", "Cell Name", "Call Drops"])) == 3


# Unit tests for J8's mapping rules and their pointers, and for vendor pack detection.
