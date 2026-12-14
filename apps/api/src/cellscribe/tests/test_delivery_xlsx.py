import copy
import io
from typing import Any

from openpyxl import load_workbook

from cellscribe.modules.delivery.reports.xlsx import render_xlsx, sheet_name
from cellscribe.tests.test_delivery_units import MANIFEST


def _open(manifest: dict[str, Any]) -> Any:
    return load_workbook(io.BytesIO(render_xlsx("Daily KPI report", "2026-12-12", manifest)))


def test_xlsx_holds_a_cover_and_one_typed_sheet_per_table() -> None:
    book = _open(MANIFEST)
    assert book.sheetnames == ["Cover", "Issues 2026-12-12"]
    cover = book["Cover"]
    assert cover["A1"].value == "Daily KPI report"
    assert cover["B3"].value == "2026-12-12"
    assert cover["B4"].value == 1
    table = book["Issues 2026-12-12"]
    row = [cell.value for cell in table[2]]
    assert row == [1, "NR_0412_2", "PSCell change success", 51.5, 74.5, "%", 4812, "failed", "critical"]
    assert isinstance(table["D2"].value, float)
    assert table.freeze_panes == "A2"
    assert table["A1"].font.b


def test_xlsx_formula_looking_text_stays_text() -> None:
    manifest = copy.deepcopy(MANIFEST)
    manifest["sheets"][0]["rows"][0]["cells"]["cell"]["name"] = "=HYPERLINK(1)"
    for lead in ("+1", "-2", "@x"):
        manifest["sheets"][0]["rows"][0]["cells"]["cell"]["sub"] = lead
        cell = _open(manifest)["Issues 2026-12-12"]
        assert cell["B2"].data_type == "s"
        assert cell["B2"].value == "=HYPERLINK(1)"
        assert cell["C2"].data_type == "s"
        assert cell["C2"].value == lead


def test_xlsx_sheet_names_are_cleaned_and_kept_apart() -> None:
    taken = {"cover"}
    assert sheet_name("A/B:C", taken) == "A B C"
    assert sheet_name("A/B:C", taken) == "A B C 2"
    assert len(sheet_name("x" * 60, taken)) == 31


# Tests of the report workbook: sheets, typed values, formula guard and sheet names.
