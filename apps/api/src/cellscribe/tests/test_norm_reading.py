import math
from datetime import date
from pathlib import Path

import pytest

from cellscribe.modules.normalisation.reading import Limits, ReadingError, read_file
from cellscribe.modules.normalisation.reading.staged import BLANK, NIL, NOT_A_NUMBER, PRESENT, SLASH_ZERO
from cellscribe.modules.normalisation.staging import ColumnAssignment, ColumnMap
from cellscribe.tests.norm_files import HEADER, MAP, csv_text, write

CSV = "text/csv"


def row(v: str = "51.5", n: str = "5", d: str = "10", cell: str = "NR_1", day: str = "2026-11-17") -> str:
    return f"{day},{cell},{v},{n},{d},100,Site,x"


def test_a_clean_file_is_staged(tmp_path: Path) -> None:
    path = write(tmp_path, csv_text(row(), row(cell="NR_2", v="60")))
    staged = read_file(path, CSV, MAP)
    assert (staged.rows_read, staged.rows_rejected, len(staged)) == (2, 0, 2)
    assert staged.cells == ["NR_1", "NR_2"]
    assert staged.cell_name(1) == "NR_2"
    assert staged.day(0) == date(2026, 11, 17)
    assert list(staged.file_rows) == [2, 3]
    assert staged.slots[1].value[1] == 60.0
    assert staged.slots[1].has_numerator
    assert staged.slots[2].has_value
    assert not staged.slots[2].has_numerator
    assert staged.columns_unmapped == 1
    assert staged.first_day == staged.last_day == date(2026, 11, 17)


def test_each_missing_kind_and_a_real_zero(tmp_path: Path) -> None:
    body = csv_text(
        row(v="/0"),
        row(v="NIL", cell="b"),
        row(v="", cell="c"),
        row(v="oops", cell="d"),
        row(v="0", cell="e"),
    )
    staged = read_file(write(tmp_path, body), CSV, MAP)
    slot = staged.slots[1]
    assert list(slot.why) == [SLASH_ZERO, NIL, BLANK, NOT_A_NUMBER, PRESENT]
    assert [math.isnan(x) for x in slot.value] == [True, True, True, True, False]
    assert slot.value[4] == 0.0
    assert (staged.slash_zero, staged.nil) == (1, 1)


def test_counters_count_towards_the_reasons(tmp_path: Path) -> None:
    staged = read_file(write(tmp_path, csv_text(row(n="NIL", d="/0"))), CSV, MAP)
    assert staged.slots[1].why[0] == NIL
    assert (staged.slash_zero, staged.nil) == (1, 1)
    assert staged.slots[1].value[0] == 51.5


def test_rejects_for_cell_date_and_repeated_rows(tmp_path: Path) -> None:
    body = csv_text(
        row(), row(cell=""), row(cell="x", day="never"), row(), row(cell="NR_1", day="2026-11-18")
    )
    staged = read_file(write(tmp_path, body), CSV, MAP)
    assert [(r.row_number, r.code) for r in staged.rejects] == [
        (3, "unknown_cell"),
        (4, "bad_date"),
        (5, "repeated_row"),
    ]
    assert staged.rejects[1].column_name == "Date"
    assert staged.rejects[1].detail == "never"
    assert staged.rejects[2].detail == "first on row 2"
    assert (staged.rows_read, staged.rows_rejected, len(staged)) == (5, 3, 2)
    assert staged.last_day == date(2026, 11, 18)


def test_all_rejects_are_counted_but_few_are_stored(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr("cellscribe.modules.normalisation.reading.rows.STORED_REJECTS", 2)
    staged = read_file(write(tmp_path, csv_text(*[row(cell="") for _ in range(5)])), CSV, MAP)
    assert (staged.rows_rejected, len(staged.rejects)) == (5, 2)


def test_title_rows_and_blank_rows_are_skipped(tmp_path: Path) -> None:
    body = "Daily report\n\n" + csv_text("", row(), ",,,,,,,", row(cell="z"))
    staged = read_file(write(tmp_path, body), CSV, MAP)
    assert list(staged.file_rows) == [5, 7]


@pytest.mark.parametrize(
    ("encoding", "bom"),
    [
        ("utf-8", b""),
        ("utf-8", b"\xef\xbb\xbf"),
        ("utf-16", b""),
        ("utf-16-le", b"\xff\xfe"),
        ("utf-16-be", b"\xfe\xff"),
    ],
)
def test_encodings_with_and_without_a_byte_order_mark(tmp_path: Path, encoding: str, bom: bytes) -> None:
    text = csv_text(row(cell="Zürich_1"))
    path = tmp_path / "a.csv"
    path.write_bytes(bom + text.encode(encoding))
    assert read_file(path, CSV, MAP).cell_name(0) == "Zürich_1"


def test_a_file_that_is_not_text_is_unreadable(tmp_path: Path) -> None:
    path = tmp_path / "a.csv"
    path.write_bytes(HEADER.encode() + b"\n\xff\xfe\xfd\n")
    with pytest.raises(ReadingError) as caught:
        read_file(path, CSV, MAP)
    assert caught.value.reason == "file_unreadable"


@pytest.mark.parametrize(
    ("delimiter", "decimal"), [(";", "51,5"), ("\t", "51.5"), ("|", "51.5"), (",", "51.5")]
)
def test_delimiters(tmp_path: Path, delimiter: str, decimal: str) -> None:
    lines = [HEADER.replace(",", delimiter), row(v=f'"{decimal}"').replace(",", delimiter, 1)]
    cells = ["2026-11-17", "NR_1", decimal, "5", "10", "100", "S", "x"]
    lines[1] = delimiter.join(cells)
    path = write(tmp_path, "\n".join(lines) + "\n")
    staged = read_file(path, CSV, MAP)
    assert staged.slots[1].value[0] == 51.5
    assert staged.cell_name(0) == "NR_1"


def test_quoted_delimiters_do_not_split_a_cell(tmp_path: Path) -> None:
    staged = read_file(write(tmp_path, csv_text(row(cell='"NR, 1"'))), CSV, MAP)
    assert staged.cell_name(0) == "NR, 1"


def test_headers_match_ignoring_case_and_spaces(tmp_path: Path) -> None:
    header = " date ,CELL  name,success rate (%),successes,attempts,availability (%),site name,extra"
    staged = read_file(write(tmp_path, csv_text(row(), header=header)), CSV, MAP)
    assert len(staged) == 1


def test_excel_serials_and_compact_dates_in_a_file(tmp_path: Path) -> None:
    staged = read_file(write(tmp_path, csv_text(row(day="46343"), row(day="20261118", cell="b"))), CSV, MAP)
    assert [staged.day(0), staged.day(1)] == [date(2026, 11, 17), date(2026, 11, 18)]


def test_missing_targets_raise_their_reason(tmp_path: Path) -> None:
    path = write(tmp_path, csv_text(row()))
    for kind, reason in (("cell", "no_cell_column"), ("date", "no_date_column")):
        columns = tuple(c for c in MAP.columns if c.kind != kind)
        with pytest.raises(ReadingError) as caught:
            read_file(path, CSV, ColumnMap(1, None, columns))
        assert caught.value.reason == reason
    only = tuple(c for c in MAP.columns if c.kind in ("cell", "date"))
    with pytest.raises(ReadingError) as caught:
        read_file(path, CSV, ColumnMap(1, None, only))
    assert caught.value.reason == "no_kpi_column"


def test_a_header_that_does_not_match_the_map(tmp_path: Path) -> None:
    other = ColumnMap(
        1,
        None,
        (
            ColumnAssignment("DATE_ID", "date", None),
            ColumnAssignment("NE", "cell", None),
            ColumnAssignment("X", "kpi_value", 1),
        ),
    )
    with pytest.raises(ReadingError) as caught:
        read_file(write(tmp_path, csv_text(row())), CSV, other)
    assert (caught.value.reason, caught.value.detail) == ("file_unreadable", "no_header")


def test_mapped_columns_the_file_lacks_give_no_kpi_column(tmp_path: Path) -> None:
    header = "Date,Cell Name,Other"
    with pytest.raises(ReadingError) as caught:
        read_file(write(tmp_path, csv_text("2026-11-17,a,1", header=header)), CSV, MAP)
    assert caught.value.reason == "no_kpi_column"


def test_the_header_must_sit_within_the_first_rows(tmp_path: Path) -> None:
    body = "\n".join(["title"] * 20) + "\n" + csv_text(row())
    with pytest.raises(ReadingError) as caught:
        read_file(write(tmp_path, body), CSV, MAP)
    assert caught.value.detail == "no_header"
    body = "\n".join(["title"] * 19) + "\n" + csv_text(row())
    assert len(read_file(write(tmp_path, body), CSV, MAP)) == 1


def over(tmp_path: Path, body: str, limits: Limits, detail: str) -> None:
    with pytest.raises(ReadingError) as caught:
        read_file(write(tmp_path, body), CSV, MAP, limits)
    assert (caught.value.reason, caught.value.detail) == ("file_unreadable", detail)


def test_over_the_row_limit(tmp_path: Path) -> None:
    ok = csv_text(row(), row(cell="b"))
    assert len(read_file(write(tmp_path, ok), CSV, MAP, Limits(max_rows=2))) == 2
    over(tmp_path, csv_text(row(), row(cell="b"), row(cell="c")), Limits(max_rows=2), "rows")


def test_over_the_column_limit(tmp_path: Path) -> None:
    over(tmp_path, csv_text(row()), Limits(max_columns=7), "columns")


def test_over_the_cell_length_limit(tmp_path: Path) -> None:
    over(tmp_path, csv_text(row(cell="x" * 11)), Limits(max_cell_chars=10), "cell_chars")
    assert (
        len(read_file(write(tmp_path, csv_text(row(cell="x" * 10))), CSV, MAP, Limits(max_cell_chars=10)))
        == 1
    )


def test_over_the_staged_values_limit(tmp_path: Path) -> None:
    over(tmp_path, csv_text(row(), row(cell="b")), Limits(max_values=7), "values")


def test_a_line_longer_than_any_record_may_be(tmp_path: Path) -> None:
    over(
        tmp_path,
        csv_text(row()) + "x" * 200 + "\n",
        Limits(max_cell_chars=10, max_columns=10),
        "line_too_long",
    )


def test_xlsx_is_refused_in_one_place(tmp_path: Path) -> None:
    xlsx = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    with pytest.raises(ReadingError) as caught:
        read_file(write(tmp_path, "x", name="a.xlsx"), xlsx, MAP)
    assert caught.value.reason == "file_unreadable"


def test_an_empty_file(tmp_path: Path) -> None:
    with pytest.raises(ReadingError):
        read_file(write(tmp_path, ""), CSV, MAP)


def test_a_semicolon_file_with_title_rows(tmp_path: Path) -> None:
    body = "Report\nPeriod\n" + HEADER.replace(",", ";") + "\n2026-11-17;a;5,5;1;2;3;S;x\n"
    assert read_file(write(tmp_path, body), CSV, MAP).slots[1].value[0] == 5.5


# Reading tests on crafted CSV files: limits, encodings, delimiters, missing values, rejects and header rows.
