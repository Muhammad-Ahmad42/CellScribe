import io
import re
from collections.abc import Mapping
from typing import Any

import xlsxwriter
from xlsxwriter.format import Format
from xlsxwriter.worksheet import Worksheet

HEAD = ["Rank", "Cell", "Detail", "Value", "Normal", "Unit", "Impact", "Impact unit", "Severity"]
WIDTHS = [7, 18, 32, 12, 12, 8, 12, 14, 12]
BAD_NAME = re.compile(r"[\[\]:*?/\\]")


def write_value(sheet: Worksheet, row: int, col: int, value: object, style: Format | None = None) -> None:
    if value is None:
        sheet.write_blank(row, col, None, style)
    elif isinstance(value, bool):
        sheet.write_string(row, col, str(value), style)
    elif isinstance(value, int | float):
        sheet.write_number(row, col, value, style)
    else:
        sheet.write_string(row, col, str(value), style)


def sheet_name(title: str, taken: set[str]) -> str:
    base = BAD_NAME.sub(" ", title).strip("' ")[:31] or "Sheet"
    name, count = base, 1
    while name.lower() in taken:
        count += 1
        name = f"{base[: 31 - len(str(count)) - 1]} {count}"
    taken.add(name.lower())
    return name


def _line(row: Mapping[str, Any]) -> list[object]:
    cells = row["cells"]
    versus, impact = cells["value_vs_normal"], cells.get("impact")
    return [
        cells["rank"]["value"],
        cells["cell"]["name"],
        cells["cell"]["sub"],
        versus["value"],
        versus["normal"],
        versus["unit"],
        None if impact is None else impact["value"],
        None if impact is None else impact["noun"],
        cells["severity"]["value"],
    ]


def _cover(book: xlsxwriter.Workbook, title: str, period: str, manifest: Mapping[str, Any]) -> None:
    sheet = book.add_worksheet("Cover")
    bold = book.add_format({"bold": True, "font_size": 14})
    counts = manifest["counts"]
    sheet.set_column(0, 0, 18)
    sheet.set_column(1, 1, 40)
    write_value(sheet, 0, 0, title, bold)
    for index, (label, value) in enumerate(
        [
            ("Period", period),
            ("Issues", counts["issues"]),
            ("Critical", counts["critical"]),
            ("Major", counts["major"]),
            ("Minor", counts["minor"]),
        ],
        start=2,
    ):
        write_value(sheet, index, 0, label)
        write_value(sheet, index, 1, value, book.add_format({"align": "left", "num_format": "0"}))


def _table(book: xlsxwriter.Workbook, name: str, sheet: Mapping[str, Any]) -> None:
    page = book.add_worksheet(name)
    head = book.add_format({"bold": True, "bg_color": "#E6EAF2", "bottom": 1})
    number = book.add_format({"num_format": "#,##0.00", "font_name": "Consolas"})
    for col, (label, width) in enumerate(zip(HEAD, WIDTHS, strict=True)):
        page.write_string(0, col, label, head)
        page.set_column(col, col, width)
    for index, each in enumerate(sheet["rows"], start=1):
        for col, value in enumerate(_line(each)):
            numeric = isinstance(value, int | float) and not isinstance(value, bool)
            write_value(page, index, col, value, number if numeric else None)
    page.freeze_panes(1, 0)


def render_xlsx(title: str, period: str, manifest: Mapping[str, Any]) -> bytes:
    out = io.BytesIO()
    book = xlsxwriter.Workbook(out, {"in_memory": True})
    book.set_properties({"title": title, "author": "CellScribe"})
    _cover(book, title, period, manifest)
    taken = {"cover"}
    for each in manifest["sheets"]:
        _table(book, sheet_name(str(each["title"]), taken), each)
    book.close()
    return out.getvalue()


# The report workbook: a cover sheet and one typed table sheet per day, text-only strings, frozen headers.
