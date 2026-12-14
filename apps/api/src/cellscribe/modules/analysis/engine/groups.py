from collections import defaultdict
from collections.abc import Sequence
from dataclasses import dataclass
from datetime import date
from uuid import UUID

from cellscribe.modules.analysis.engine.constants import GROUP_MIN_CELLS
from cellscribe.modules.analysis.engine.severity import LEVELS
from cellscribe.modules.analysis.schemas import Severity


@dataclass(frozen=True)
class GroupItem:
    issue_id: UUID
    cell_id: int
    site: str
    slot: int
    severity: Severity
    impact: float
    key: str
    family: str
    started_on: date


@dataclass(frozen=True)
class Folded:
    key: str
    family: str
    issue_ids: tuple[UUID, ...]
    cell_count: int
    site_count: int
    slots: tuple[int, ...]
    severity: Severity
    impact: float
    started_on: date


def fold(items: Sequence[GroupItem], minimum: int = GROUP_MIN_CELLS) -> list[Folded]:
    by_key: dict[str, list[GroupItem]] = defaultdict(list)
    for each in items:
        by_key[each.key].append(each)
    groups = []
    for key, members in by_key.items():
        cells = {each.cell_id for each in members}
        if len(cells) < minimum:
            continue
        groups.append(
            Folded(
                key=key,
                family=members[0].family,
                issue_ids=tuple(each.issue_id for each in members),
                cell_count=len(cells),
                site_count=len({each.site for each in members}),
                slots=tuple(sorted({each.slot for each in members})),
                severity=max((each.severity for each in members), key=LEVELS.index),
                impact=sum(each.impact for each in members),
                started_on=min(each.started_on for each in members),
            )
        )
    return sorted(groups, key=lambda each: (-each.impact, each.key))


# Groups: issues that share a signature, or else a family, on enough cells fold into one network-wide group.
