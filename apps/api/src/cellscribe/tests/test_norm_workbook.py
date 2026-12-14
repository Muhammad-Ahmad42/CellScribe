import zipfile
from datetime import date, datetime
from pathlib import Path

import pytest
from openpyxl import Workbook

from cellscribe.modules.normalisation.reading import Limits, ReadingError, read_file
from cellscribe.modules.normalisation.reading.workbook import xlsx_records
from cellscribe.modules.normalisation.topology_parse import parse_topology
from cellscribe.tests.norm_files import HEADER, MAP, csv_text, write

XLSX = "xlsx"
SHEET_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"


def workbook(path: Path, rows: list[list[object]]) -> Path:
    book = Workbook()
    sheet = book.active
    assert sheet is not None
    for line in rows:
        sheet.append(line)
    book.save(path)
    return path


def test_a_workbook_loads_like_its_csv_twin(tmp_path: Path) -> None:
    csv_path = write(
        tmp_path, csv_text("2026-11-17,NR_1,51.5,5,10,100,Site,x", "2026-11-18,NR_1,60,6,10,99,Site,x")
    )
    head: list[object] = [*HEADER.split(",")]
    rows: list[list[object]] = [
        head,
        [datetime(2026, 11, 17), "NR_1", 51.5, 5, 10, 100, "Site", "x"],
        [datetime(2026, 11, 18), "NR_1", 60.0, 6.0, 10, 99, "Site", "x"],
    ]
    path = workbook(tmp_path / "a.xlsx", rows)
    twin, staged = read_file(csv_path, "text/csv", MAP), read_file(path, SHEET_TYPE, MAP)
    assert (staged.rows_read, staged.rows_rejected, len(staged)) == (2, 0, 2)
    assert staged.cells == twin.cells
    assert list(staged.days) == list(twin.days)
    assert staged.day(0) == date(2026, 11, 17)
    assert list(staged.slots[1].value) == list(twin.slots[1].value)
    assert list(staged.slots[1].denominator) == list(twin.slots[1].denominator)


def test_a_workbook_with_too_many_rows_fails(tmp_path: Path) -> None:
    path = workbook(tmp_path / "big.xlsx", [["a", "b"], [1, 2], [3, 4], [5, 6]])
    with pytest.raises(ReadingError) as caught:
        list(xlsx_records(path, Limits(max_rows=2)))
    assert caught.value.detail == "rows"


def test_an_oversized_expanded_workbook_fails(tmp_path: Path) -> None:
    path = workbook(tmp_path / "a.xlsx", [["a", "b"], [1, 2]])
    with pytest.raises(ReadingError) as caught:
        list(xlsx_records(path, Limits(), expanded_limit=100))
    assert caught.value.detail == "expanded_size"


def test_a_malformed_workbook_fails_cleanly(tmp_path: Path) -> None:
    path = tmp_path / "bad.xlsx"
    path.write_bytes(b"PK\x03\x04 not really a workbook")
    with pytest.raises(ReadingError) as caught:
        read_file(path, SHEET_TYPE, MAP)
    assert caught.value.reason == "file_unreadable"
    broken = tmp_path / "broken.xlsx"
    with zipfile.ZipFile(broken, "w") as archive:
        archive.writestr("hello.txt", "x")
    with pytest.raises(ReadingError):
        read_file(broken, SHEET_TYPE, MAP)


def test_a_site_list_loads_from_a_workbook(tmp_path: Path) -> None:
    head: list[object] = ["Site", "Cell", "Latitude", "Longitude", "Band", "Sector", "Azimuth", "Groups"]
    path = workbook(
        tmp_path / "sites.xlsx",
        [
            head,
            ["S1", "C1", 24.86, 67.0, "L1800", 1, 120.0, "region:South"],
            ["S1", "C2", 99, 67, "L1800", 2, 0, ""],
        ],
    )
    parsed = parse_topology(path, SHEET_TYPE)
    assert [cell.name for cell in parsed.cells] == ["C1"]
    assert parsed.cells[0].azimuth == 120
    assert parsed.rejected == 1


# Tests for the XLSX reader: parity with CSV, the limits, malformed files and site lists.
