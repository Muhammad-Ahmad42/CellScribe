from typing import Literal

from cellscribe.modules.manager.schemas_workload import WorkloadRow

Sort = Literal[
    "-longest_wait",
    "longest_wait",
    "person",
    "-person",
    "-open_issues",
    "open_issues",
    "-notes",
    "notes",
    "-approvals",
    "approvals",
    "-turnaround",
    "turnaround",
]
DEFAULT_SORT: Sort = "-longest_wait"


def number_of(row: WorkloadRow, column: str) -> float | None:
    if column == "longest_wait":
        return None if row.longest_wait is None else -row.longest_wait.since.timestamp()
    if column == "turnaround":
        return None if row.approval_turnaround_min is None else float(row.approval_turnaround_min)
    own = {"open_issues": row.open_issues, "notes": row.notes_waiting, "approvals": row.approvals_waiting}
    return float(own[column])


def name_of(row: WorkloadRow) -> str:
    return "" if row.person is None else row.person.name.casefold()


def sort_rows(rows: list[WorkloadRow], sort: str) -> list[WorkloadRow]:
    column, descending = sort.lstrip("-"), sort.startswith("-")
    people = sorted((each for each in rows if each.kind == "person"), key=name_of)
    tail = [each for each in rows if each.kind == "not_assigned"]
    if column == "person":
        return [*sorted(people, key=name_of, reverse=descending), *tail]
    known = [each for each in people if number_of(each, column) is not None]
    unknown = [each for each in people if number_of(each, column) is None]
    known.sort(key=lambda each: number_of(each, column) or 0.0, reverse=descending)
    return [*known, *unknown, *tail]


# H2's one sorted column: people by the chosen column, those with no value after them, "Not assigned" last.
