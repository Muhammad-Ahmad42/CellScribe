from collections.abc import Sequence

from xlsxwriter.worksheet import Worksheet

BOOK_OPTIONS = {"in_memory": True, "strings_to_formulas": False, "strings_to_urls": False}


def write_cell(sheet: Worksheet, row: int, col: int, value: object) -> None:
    if value is None:
        sheet.write_blank(row, col, None)
    elif isinstance(value, bool):
        sheet.write_string(row, col, str(value))
    elif isinstance(value, int | float):
        sheet.write_number(row, col, value)
    else:
        sheet.write_string(row, col, str(value))


def write_cells(sheet: Worksheet, row: int, values: Sequence[object]) -> None:
    for col, value in enumerate(values):
        write_cell(sheet, row, col, value)


# Writes phone-supplied values as plain strings or numbers so a workbook never holds a formula or a link.
