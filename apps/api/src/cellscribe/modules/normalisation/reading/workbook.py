import zipfile
from collections.abc import Generator
from datetime import date, datetime
from pathlib import Path

from openpyxl import load_workbook
from openpyxl.utils.exceptions import InvalidFileException
from openpyxl.xml import DEFUSEDXML

from cellscribe.modules.normalisation.reading.staged import Limits, ReadingError

XLSX_TYPES = frozenset({"xlsx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"})
MAX_PARTS = 2_000
MAX_EXPANDED_BYTES = 1_000_000_000
MAX_RATIO = 200


def _unreadable(detail: str, error: Exception | None = None) -> ReadingError:
    failure = ReadingError("file_unreadable", detail)
    failure.__cause__ = error
    return failure


def check_archive(path: Path, limit: int = MAX_EXPANDED_BYTES) -> None:
    try:
        with zipfile.ZipFile(path) as archive:
            parts = archive.infolist()
    except (zipfile.BadZipFile, OSError) as error:
        raise _unreadable("xlsx", error) from error
    expanded = sum(part.file_size for part in parts)
    packed = max(sum(part.compress_size for part in parts), 1)
    if (
        len(parts) > MAX_PARTS
        or expanded > limit
        or (expanded / packed > MAX_RATIO and expanded > limit // 100)
    ):
        raise _unreadable("expanded_size")


def cell_text(value: object) -> str:
    if value is None:
        return ""
    if isinstance(value, datetime):
        return value.date().isoformat() if value.time() == datetime.min.time() else value.isoformat()
    if isinstance(value, date):
        return value.isoformat()
    if isinstance(value, bool):
        return str(int(value))
    if isinstance(value, float) and value.is_integer() and abs(value) < 1e15:
        return str(int(value))
    return str(value)


def xlsx_records(
    path: Path, limits: Limits, expanded_limit: int = MAX_EXPANDED_BYTES
) -> Generator[list[str]]:
    if not DEFUSEDXML:
        raise _unreadable("parser")
    check_archive(path, expanded_limit)
    try:
        book = load_workbook(path, read_only=True, data_only=True)
    except (zipfile.BadZipFile, InvalidFileException, KeyError, ValueError, OSError, SyntaxError) as error:
        raise _unreadable("xlsx", error) from error
    try:
        sheet = book.worksheets[0]
        for count, line in enumerate(sheet.iter_rows(values_only=True, max_col=limits.max_columns)):
            if count > limits.max_rows:
                raise _unreadable("rows")
            yield [cell_text(value) for value in line]
    except (zipfile.BadZipFile, KeyError, ValueError, IndexError, SyntaxError, OSError) as error:
        raise _unreadable("xlsx", error) from error
    finally:
        book.close()


# Reads the first sheet of an XLSX file as rows of text, safely: refuses zip bombs and over-long sheets.
