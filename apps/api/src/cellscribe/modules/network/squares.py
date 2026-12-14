from collections.abc import Collection, Mapping
from dataclasses import dataclass, field

from cellscribe.modules.analysis.service import WorstCell
from cellscribe.modules.network.common import KpiRef
from cellscribe.modules.network.days import RANK, DayState
from cellscribe.modules.network.schemas import Square, Worst

FEW = 0.05
SOME = 0.15


@dataclass(frozen=True)
class Pick:
    severities: frozenset[str] = frozenset()
    kpi_name: str | None = None
    kpis: Mapping[str, KpiRef] = field(default_factory=dict)


def group_level(below: int, total: int) -> int:
    if below == 0:
        return 0
    share = below / total
    return 1 if share < FEW else 2 if share < SOME else 3


def _worst(found: WorstCell | None, kpis: Mapping[str, KpiRef]) -> Worst | None:
    ref = None if found is None else kpis.get(found.kpi_name)
    if found is None or ref is None:
        return None
    return Worst(kpi=ref, value=found.value, normal=found.normal)


def _missing(state: DayState) -> Square:
    return Square(
        day=state.day,
        level=None,
        critical=False,
        gap="no_data",
        normal_days=None,
        below=None,
        total=None,
        worst=None,
    )


def cell_square(state: DayState, cell_id: int, pick: Pick) -> Square:
    found = state.worst_by_cell(pick.severities, pick.kpi_name).get(cell_id)
    if not state.analysed or (found is None and cell_id not in state.with_data):
        return _missing(state)
    level = 0 if found is None else RANK.get(found.severity, 0)
    critical = found is not None and found.severity == "critical"
    return Square(
        day=state.day,
        level=level,
        critical=critical,
        gap=None,
        normal_days=None,
        below=None,
        total=None,
        worst=_worst(found, pick.kpis),
    )


def group_square(state: DayState, cells: Collection[int], pick: Pick) -> Square:
    total = len(state.with_data.intersection(cells))
    if not state.analysed or total == 0:
        return _missing(state)
    flagged = state.worst_by_cell(pick.severities, pick.kpi_name)
    inside = [flagged[c] for c in flagged if c in cells]
    below = len(inside)
    return Square(
        day=state.day,
        level=group_level(below, max(total, below)),
        critical=any(each.severity == "critical" for each in inside),
        gap=None,
        normal_days=None,
        below=below,
        total=max(total, below),
        worst=None,
    )


# The heatmap's squares: a cell's day from its worst issue, a group's day from its cells below normal.
