import codecs
import csv
from collections.abc import Generator, Iterator
from contextlib import closing
from itertools import islice
from pathlib import Path

from cellscribe.modules.normalisation.packs import match_pack
from cellscribe.modules.normalisation.reading.staged import Limits, ReadingError
from cellscribe.modules.normalisation.reading.workbook import XLSX_TYPES, xlsx_records

DELIMITERS = (",", ";", "\t", "|")
CSV_TYPES = frozenset({"text/csv", "csv"})
BOMS = ((codecs.BOM_UTF8, "utf-8-sig"), (codecs.BOM_UTF16_LE, "utf-16"), (codecs.BOM_UTF16_BE, "utf-16"))
SAMPLE_LINES = 20


def encoding_of(path: Path) -> str:
    with path.open("rb") as stream:
        head = stream.read(4)
    for bom, name in BOMS:
        if head.startswith(bom):
            return name
    return "utf-8"


def detect_delimiter(path: Path, encoding: str) -> str:
    with path.open(encoding=encoding, newline="") as stream:
        lines = [line for line in islice(stream, SAMPLE_LINES * 4) if line.strip()][:SAMPLE_LINES]
    best, best_score = ",", (0, 0)
    for delimiter in DELIMITERS:
        counts = [len(next(csv.reader([line], delimiter=delimiter), [])) for line in lines]
        counts = [size for size in counts if size > 1]
        if not counts:
            continue
        width = max(set(counts), key=lambda size: (counts.count(size), size))
        score = (counts.count(width), width)
        if score > best_score:
            best, best_score = delimiter, score
    return best


def csv_records(path: Path, limits: Limits) -> tuple[str, Generator[list[str]]]:
    encoding = encoding_of(path)
    try:
        delimiter = detect_delimiter(path, encoding)
    except (UnicodeError, csv.Error) as error:
        raise ReadingError("file_unreadable", "csv") from error
    return delimiter, _rows(path, encoding, delimiter, limits)


def _rows(path: Path, encoding: str, delimiter: str, limits: Limits) -> Generator[list[str]]:
    try:
        with path.open(encoding=encoding, newline="") as stream:
            yield from csv.reader(_bounded(stream, limits), delimiter=delimiter)
    except (UnicodeError, csv.Error) as error:
        raise ReadingError("file_unreadable", "csv") from error


def _bounded(lines: Iterator[str], limits: Limits) -> Generator[str]:
    cap = limits.max_cell_chars * limits.max_columns + limits.max_columns
    for line in lines:
        if len(line) > cap:
            raise ReadingError("file_unreadable", "line_too_long")
        yield line


def records(path: Path, media_type: str, limits: Limits) -> tuple[str, Generator[list[str]]]:
    if media_type in XLSX_TYPES:
        return ",", xlsx_records(path, limits)
    if media_type not in CSV_TYPES:
        raise ReadingError("file_unreadable", "type")
    return csv_records(path, limits)


def file_headers(path: Path, media_type: str, limits: Limits | None = None) -> tuple[str, ...]:
    bounds = limits or Limits()
    first: tuple[str, ...] = ()
    _, rows = records(path, media_type, bounds)
    with closing(rows):
        for record in islice(rows, bounds.header_rows):
            cells = tuple(cell.strip() for cell in record)
            if sum(1 for cell in cells if cell) < 2:
                continue
            if match_pack(cells) is not None:
                return cells
            first = first or cells
    if not first:
        raise ReadingError("file_unreadable", "no_header")
    return first


# The one place that turns a file into rows of text, from CSV or XLSX.
