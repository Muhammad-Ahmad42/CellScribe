from collections import Counter
from collections.abc import Callable, Mapping, Sequence
from dataclasses import dataclass, field
from uuid import UUID

from sqlalchemy import RowMapping

from cellscribe.modules.analysis.engine.detect import deviation_z
from cellscribe.modules.analysis.results import texts
from cellscribe.modules.analysis.results.names import Lookups

SEVERITY_ORDER = {"critical": 3, "major": 2, "minor": 1}
STATE_ORDER = {"new": 0, "assigned": 1, "watching": 2, "dismissed": 3}


@dataclass
class Unit:
    kind: str
    key: UUID
    rows: list[RowMapping]
    impact: float
    severity: str
    state: str
    deviation: float
    cell: str
    kpi: str
    cause: str
    rank: int = 0
    group: RowMapping | None = field(default=None)

    def main(self) -> RowMapping:
        return self.rows[0]


def _deviation(row: RowMapping, look: Lookups) -> float:
    better = look.kpis[row["slot"]].better
    return deviation_z(row["gap"], row["band_low"], row["band_high"], better)


def _cause(row: RowMapping, names: Mapping[str, str]) -> str:
    code = row["cause_code"]
    return "" if code is None else names.get(code) or texts.humanise(code)


def _issue_unit(row: RowMapping, look: Lookups, names: Mapping[str, str]) -> Unit:
    return Unit(
        "issue",
        row["id"],
        [row],
        float(row["impact"]),
        row["severity"],
        row["state"],
        _deviation(row, look),
        look.cells[row["cell_id"]].name.casefold(),
        look.kpis[row["slot"]].name.casefold(),
        _cause(row, names).casefold(),
    )


def main_slot(rows: Sequence[RowMapping]) -> int:
    counts: Counter[int] = Counter(int(each["slot"]) for each in rows)
    weight: dict[int, float] = {}
    for each in rows:
        weight[int(each["slot"])] = weight.get(int(each["slot"]), 0.0) + float(each["impact"])
    return min(counts, key=lambda slot: (-counts[slot], -weight[slot], slot))


def _episode_unit(
    key: UUID, rows: list[RowMapping], group: RowMapping, look: Lookups, names: Mapping[str, str]
) -> Unit:
    states = {each["state"] for each in rows}
    slot = main_slot(rows)
    lead = sorted((each for each in rows if each["slot"] == slot), key=lambda each: -float(each["impact"]))
    ordered = lead + [each for each in rows if each["slot"] != slot]
    code = group["cause_code"]
    return Unit(
        "episode",
        key,
        ordered,
        sum(float(each["impact"]) for each in rows),
        group["severity"],
        next(iter(states)) if len(states) == 1 else "new",
        max(_deviation(each, look) for each in rows),
        texts.group_name(group["family"], group["site_count"], group["name"]).casefold(),
        look.kpis[slot].name.casefold(),
        "" if code is None else (names.get(code) or texts.humanise(code)).casefold(),
        group=group,
    )


def fold(
    rows: Sequence[RowMapping], groups: Mapping[UUID, RowMapping], look: Lookups, names: Mapping[str, str]
) -> list[Unit]:
    members: dict[UUID, list[RowMapping]] = {}
    units: list[Unit] = []
    for row in rows:
        gid = row["group_id"]
        if gid is not None and gid in groups:
            members.setdefault(gid, []).append(row)
        else:
            units.append(_issue_unit(row, look, names))
    units += [_episode_unit(key, found, groups[key], look, names) for key, found in members.items()]
    units.sort(key=lambda each: (-each.impact, str(each.key)))
    for place, each in enumerate(units, start=1):
        each.rank = place
    return units


TextKeys = Callable[[Unit], str]
NumberKeys = Callable[[Unit], float]
NUMBERS: dict[str, NumberKeys] = {
    "impact": lambda u: u.impact,
    "deviation": lambda u: u.deviation,
    "severity": lambda u: SEVERITY_ORDER[u.severity],
    "state": lambda u: STATE_ORDER[u.state],
}
TEXTS: dict[str, TextKeys] = {"cell": lambda u: u.cell, "kpi": lambda u: u.kpi, "cause": lambda u: u.cause}


def order(units: list[Unit], sort: str) -> list[Unit]:
    reverse, name = sort.startswith("-"), sort.lstrip("-")
    if name in NUMBERS:
        return sorted(units, key=NUMBERS[name], reverse=reverse)
    return sorted(units, key=TEXTS[name], reverse=reverse)


# The worklist's units: issues, and the issues of one episode folded into a single row, then sorted.
