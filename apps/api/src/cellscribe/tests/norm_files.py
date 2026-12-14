from pathlib import Path

from cellscribe.modules.normalisation.staging import ColumnAssignment, ColumnMap

HEADER = "Date,Cell Name,Success Rate (%),Successes,Attempts,Availability (%),Site Name,Extra"
MAP = ColumnMap(
    1,
    None,
    (
        ColumnAssignment("Date", "date", None),
        ColumnAssignment("Cell Name", "cell", None),
        ColumnAssignment("Success Rate (%)", "kpi_value", 1),
        ColumnAssignment("Successes", "kpi_numerator", 1),
        ColumnAssignment("Attempts", "kpi_denominator", 1),
        ColumnAssignment("Availability (%)", "kpi_value", 2),
        ColumnAssignment("Site Name", "ignored", None),
    ),
)


def write(folder: Path, body: str, encoding: str = "utf-8", name: str = "a.csv") -> Path:
    path = folder / name
    path.write_bytes(body.encode(encoding))
    return path


def csv_text(*rows: str, header: str = HEADER) -> str:
    return "\n".join([header, *rows]) + "\n"


# Helpers for the reading tests: a column map, a header and a way to write crafted CSV files.
