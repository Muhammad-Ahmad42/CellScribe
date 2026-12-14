import re
from collections.abc import Iterable
from dataclasses import dataclass

from cellscribe.modules.normalisation.staging import TargetKind

SPACES = re.compile(r"\s+")


def header_key(header: str) -> str:
    return SPACES.sub(" ", header.strip()).casefold()


@dataclass(frozen=True)
class PackKpi:
    code: str
    name: str
    unit: str
    better: str
    agg: str


@dataclass(frozen=True)
class PackColumn:
    header: str
    kind: TargetKind
    kpi: str | None = None


@dataclass(frozen=True)
class Pack:
    code: str
    label: str
    rat: str
    date_formats: tuple[str, ...]
    columns: tuple[PackColumn, ...]
    kpis: tuple[PackKpi, ...]

    def present(self, headers: Iterable[str]) -> tuple[PackColumn, ...]:
        keys = {header_key(header) for header in headers}
        return tuple(column for column in self.columns if header_key(column.header) in keys)

    def matches(self, headers: Iterable[str]) -> bool:
        found = self.present(headers)
        kinds = {column.kind for column in found}
        return {"cell", "date"} <= kinds and bool(kinds & {"kpi_value", "kpi_numerator", "kpi_denominator"})


# The vendor pack types: header names to targets, with the KPIs a pack brings and the date formats it writes.
