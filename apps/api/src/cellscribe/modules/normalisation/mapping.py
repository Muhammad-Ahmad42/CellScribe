import re
from collections import defaultdict
from collections.abc import Mapping, Sequence
from dataclasses import dataclass

from cellscribe.modules.normalisation.staging import ColumnAssignment

KPI_KINDS = ("kpi_value", "kpi_numerator", "kpi_denominator")
CELL_AND_DATE = "Map one column to the cell name and one to the date"
NEED_DENOMINATOR = "Map the denominator too, or neither"
NEED_NUMERATOR = "Map the numerator too, or neither"
NEED_WEIGHT = "Choose the KPI that weights this rate"
NEED_KPI = "Choose a KPI for this column"


@dataclass(frozen=True)
class KpiInfo:
    name: str
    agg: str
    weight_slot: int | None


@dataclass(frozen=True)
class MapProblem:
    pointer: str
    message: str


def _target_label(kpis: Mapping[int, KpiInfo], slot: int, kind: str) -> str:
    name = kpis[slot].name if slot in kpis else f"KPI {slot}"
    return name if kind == "kpi_value" else f"{name} {kind.removeprefix('kpi_')}"


def _by_slot(columns: Sequence[ColumnAssignment]) -> dict[int, dict[str, list[int]]]:
    slots: dict[int, dict[str, list[int]]] = defaultdict(lambda: defaultdict(list))
    for index, each in enumerate(columns):
        if each.kind in KPI_KINDS and each.slot is not None:
            slots[each.slot][each.kind].append(index)
    return slots


def _once(columns: Sequence[ColumnAssignment], kpis: Mapping[int, KpiInfo]) -> list[MapProblem]:
    found: list[MapProblem] = []
    for slot, kinds in _by_slot(columns).items():
        for kind, indexes in kinds.items():
            first = columns[indexes[0]].header
            label = _target_label(kpis, slot, kind)
            found += [
                MapProblem(f"/columns/{i}/target", f"{label} is already mapped to {first}")
                for i in indexes[1:]
            ]
    return found


def _counters(columns: Sequence[ColumnAssignment], kpis: Mapping[int, KpiInfo]) -> list[MapProblem]:
    found: list[MapProblem] = []
    for slot, kinds in _by_slot(columns).items():
        numerators, denominators = kinds["kpi_numerator"], kinds["kpi_denominator"]
        if numerators and not denominators:
            found.append(MapProblem(f"/columns/{numerators[0]}/target", NEED_DENOMINATOR))
        elif denominators and not numerators:
            found.append(MapProblem(f"/columns/{denominators[0]}/target", NEED_NUMERATOR))
        elif not numerators and kinds["kpi_value"]:
            info = kpis.get(slot)
            if info is not None and info.agg == "ratio" and info.weight_slot is None:
                found.append(MapProblem(f"/columns/{kinds['kpi_value'][0]}/target", NEED_WEIGHT))
    return found


def _order(problem: MapProblem) -> int:
    found = re.search(r"/columns/(\d+)/", problem.pointer)
    return int(found.group(1)) if found else -1


def check_map(columns: Sequence[ColumnAssignment], kpis: Mapping[int, KpiInfo]) -> list[MapProblem]:
    problems: list[MapProblem] = []
    cells = sum(1 for each in columns if each.kind == "cell")
    dates = sum(1 for each in columns if each.kind == "date")
    if cells != 1 or dates != 1:
        problems.append(MapProblem("/columns", CELL_AND_DATE))
    problems += [
        MapProblem(f"/columns/{i}/target", NEED_KPI)
        for i, each in enumerate(columns)
        if each.kind in KPI_KINDS and each.slot is None
    ]
    problems += _once(columns, kpis) + _counters(columns, kpis)
    return sorted(problems, key=_order)


# J8's mapping rules (P78): the problems of a draft map, each with the contract's pointer and J8's text.
