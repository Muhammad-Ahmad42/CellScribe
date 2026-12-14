import csv
import math
from dataclasses import dataclass, field
from pathlib import Path

from cellscribe.modules.normalisation.packs import header_key
from cellscribe.modules.normalisation.reading.source import detect_delimiter, encoding_of
from cellscribe.modules.normalisation.reading.staged import Limits, ReadingError
from cellscribe.modules.normalisation.reading.workbook import xlsx_records

KINDS = frozenset({"region", "cluster", "vendor", "custom"})
REQUIRED = ("site", "cell", "latitude", "longitude", "band")
HEADER_ROWS = 20
MAX_ROWS = 1_000_000
MAX_GROUP_CHARS = 200
STORED_REJECTS = 10_000
GSM_PREFIXES = ("DCS", "PCS", "G")
LTE_PREFIXES = ("L", "B", "E")
UMTS_PREFIXES = ("U", "W")


class TopologyUnreadableError(Exception):
    pass


class TopologyColumnsError(Exception):
    pass


@dataclass(frozen=True)
class TopologyReject:
    row: int
    column: str
    code: str


@dataclass(frozen=True)
class CellRow:
    name: str
    site: str
    rat: str
    band: str
    sector: int | None
    azimuth: int | None
    groups: tuple[tuple[str, str], ...]


@dataclass
class Parsed:
    rows_read: int = 0
    rejected: int = 0
    sites: dict[str, tuple[float, float]] = field(default_factory=dict)
    cells: list[CellRow] = field(default_factory=list)
    rejects: list[TopologyReject] = field(default_factory=list)


def rat_of(band: str) -> str | None:
    value = band.strip().upper()
    if value.startswith("N"):
        return "NR"
    if value.startswith(GSM_PREFIXES):
        return "GSM"
    if value.startswith(LTE_PREFIXES):
        return "LTE"
    return "UMTS" if value.startswith(UMTS_PREFIXES) else None


def _number(raw: str) -> float | None:
    for candidate in (raw, raw.replace(",", ".")):
        try:
            value = float(candidate)
        except ValueError:
            continue
        return value if math.isfinite(value) else None
    return None


def groups_of(raw: str) -> tuple[tuple[str, str], ...]:
    found: list[tuple[str, str]] = []
    for item in (part.strip() for part in raw.split(";")):
        if not item:
            continue
        kind, _, name = item.partition(":")
        pair = (
            (kind.strip().lower(), name.strip())
            if name.strip() and kind.strip().lower() in KINDS
            else ("custom", item)
        )
        if pair not in found:
            found.append((pair[0], pair[1][:MAX_GROUP_CHARS]))
    return tuple(found)


def _integer(raw: str, low: int, high: int) -> int | None:
    value = _number(raw)
    if value is None or value != int(value) or not low <= value <= high:
        return None
    return int(value)


def _header(records: list[list[str]]) -> tuple[int, dict[str, int], dict[str, str]]:
    for number, record in enumerate(records[:HEADER_ROWS]):
        keys = {header_key(cell): index for index, cell in enumerate(record) if cell.strip()}
        if all(name in keys for name in REQUIRED):
            names = {header_key(cell): cell.strip() for cell in record if cell.strip()}
            return number, keys, names
    raise TopologyColumnsError


def _check(values: dict[str, str], names: dict[str, str], seen: set[str]) -> tuple[str, str] | None:
    lat, lon = _number(values["latitude"]), _number(values["longitude"])
    checks = (
        (not values["cell"], "cell", "missing_cell_name"),
        (not values["site"], "site", "missing_site"),
        (not values["latitude"], "latitude", "missing_coordinates"),
        (not values["longitude"], "longitude", "missing_coordinates"),
        (lat is None or not -90 <= lat <= 90, "latitude", "bad_coordinates"),
        (lon is None or not -180 <= lon <= 180, "longitude", "bad_coordinates"),
        (rat_of(values["band"]) is None, "band", "unknown_band"),
        (bool(values["azimuth"]) and _integer(values["azimuth"], 0, 359) is None, "azimuth", "bad_azimuth"),
        (values["cell"] in seen, "cell", "repeated_cell"),
    )
    found = next(((key, code) for failed, key, code in checks if failed), None)
    return None if found is None else (names.get(found[0], found[0].title()), found[1])


def _sheet_records(path: Path) -> list[list[str]]:
    found: list[list[str]] = []
    try:
        for record in xlsx_records(path, Limits(max_rows=MAX_ROWS)):
            found.append(record)
    except ReadingError as error:
        raise TopologyUnreadableError from error
    return found


def _records(path: Path, media_type: str = "text/csv") -> list[list[str]]:
    if media_type != "text/csv":
        return _sheet_records(path)
    try:
        encoding = encoding_of(path)
        delimiter = detect_delimiter(path, encoding)
        with path.open(encoding=encoding, newline="") as stream:
            found = []
            for record in csv.reader(stream, delimiter=delimiter):
                found.append(record)
                if len(found) > MAX_ROWS:
                    raise TopologyUnreadableError
            return found
    except (UnicodeError, csv.Error, OSError) as error:
        raise TopologyUnreadableError from error


def parse_topology(path: Path, media_type: str = "text/csv") -> Parsed:
    records = _records(path, media_type)
    start, keys, names = _header(records)
    parsed, seen = Parsed(), set[str]()
    for number, record in enumerate(records[start + 1 :], start=start + 2):
        if not any(cell.strip() for cell in record):
            continue
        parsed.rows_read += 1
        pick = {name: record[index].strip() if index < len(record) else "" for name, index in keys.items()}
        values = {name: pick.get(name, "") for name in (*REQUIRED, "sector", "azimuth", "groups")}
        failed = _check(values, names, seen)
        if failed is not None:
            parsed.rejected += 1
            if len(parsed.rejects) < STORED_REJECTS:
                parsed.rejects.append(TopologyReject(number, failed[0], failed[1]))
            continue
        seen.add(values["cell"])
        _accept(parsed, values)
    return parsed


def _accept(parsed: Parsed, values: dict[str, str]) -> None:
    lat, lon = _number(values["latitude"]), _number(values["longitude"])
    if lat is None or lon is None:
        raise TopologyUnreadableError
    parsed.sites[values["site"]] = (lat, lon)
    sector = _integer(values["sector"], 0, 32767) if values["sector"] else None
    azimuth = _integer(values["azimuth"], 0, 359) if values["azimuth"] else None
    rat = rat_of(values["band"])
    if rat is None:
        raise TopologyUnreadableError
    parsed.cells.append(
        CellRow(
            values["cell"], values["site"], rat, values["band"], sector, azimuth, groups_of(values["groups"])
        )
    )


# Parses a site list CSV or XLSX into sites, cells, groups and the first rejected rows, writing nothing.
