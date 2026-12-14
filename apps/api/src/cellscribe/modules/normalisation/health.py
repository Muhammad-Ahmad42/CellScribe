from collections.abc import Mapping
from dataclasses import dataclass, field
from datetime import date

WINDOW_DAYS = 7


@dataclass
class DayCounts:
    reported: int = 0
    usable: int = 0
    outage: int = 0
    cells: set[int] = field(default_factory=set)

    @property
    def incomplete(self) -> int:
        return self.reported - self.usable - self.outage


@dataclass
class Tally:
    days: dict[int, DayCounts] = field(default_factory=dict)

    def add(self, day: int, cell: int, outage: bool, usable: bool) -> None:
        counts = self.days.setdefault(day, DayCounts())
        counts.reported += 1
        counts.usable += usable
        counts.outage += outage
        counts.cells.add(cell)


def score(usable: int, expected: int) -> int:
    if expected <= 0:
        return 0
    return min(100, (200 * usable + expected) // (2 * expected))


def expected_cells(tally: Tally, day: int, earlier: Mapping[int, set[int]]) -> int:
    found: set[int] = set(tally.days[day].cells)
    for back in range(1, WINDOW_DAYS + 1):
        found |= earlier.get(day - back, set())
        if day - back in tally.days:
            found |= tally.days[day - back].cells
    return len(found)


def day_parts(tally: Tally, earlier: Mapping[int, set[int]]) -> dict[int, dict[str, int]]:
    parts: dict[int, dict[str, int]] = {}
    for day, counts in tally.days.items():
        parts[day] = {
            "expected": expected_cells(tally, day, earlier),
            "reported": counts.reported,
            "usable": counts.usable,
            "outage": counts.outage,
            "incomplete": counts.incomplete,
        }
    return parts


def combined(parts: Mapping[int, Mapping[str, int]]) -> int | None:
    expected = sum(each["expected"] for each in parts.values())
    if expected <= 0:
        return None
    return score(sum(each["usable"] for each in parts.values()), expected)


def day_key(ordinal: int) -> str:
    return date.fromordinal(ordinal).isoformat()


# Data health (provisional, B14): usable over expected cells per source and day, with the parts it came from.
