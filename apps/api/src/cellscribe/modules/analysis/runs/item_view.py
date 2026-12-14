from datetime import date

from cellscribe.modules.analysis.models import RunRow
from cellscribe.modules.analysis.runs import gather as read
from cellscribe.modules.analysis.runs.gather import Gathered
from cellscribe.modules.analysis.runs.marks import Marks, partial_mark
from cellscribe.modules.analysis.runs.run_schemas import RunListItem
from cellscribe.modules.analysis.runs.schemas import PartialMark, RunScopeSummary


def partial_of(row: RunRow, found: Gathered, marks: Marks) -> PartialMark | None:
    loads = found.loads.get(row.id, [])
    first = loads[0] if loads else None
    return partial_mark(marks.expectations.get(row.day, []), first)


def scope_summary(row: RunRow) -> RunScopeSummary:
    scope = row.scope
    return RunScopeSummary(
        cells=scope.cells_kind,
        group_name=scope.group_name,
        cell_count=row.cell_count,
        kpi_count=None if scope.kpi_slots is None else len(scope.kpi_slots),
    )


def list_item(row: RunRow, found: Gathered, marks: Marks) -> RunListItem:
    counts, missing = read.issues_view(row, found)
    newer = row.superseded_by
    return RunListItem(
        id=row.id,
        kind=row.kind,
        day=row.day,
        trigger=row.scope.trigger,
        scope=scope_summary(row),
        started_at=row.started_at,
        finished_at=row.finished_at,
        state=read.state_of(row, found),
        file_count=len(found.loads.get(row.id, [])),
        health_score=row.health_score,
        health_missing=read.health_missing(row, found),
        issue_counts=counts,
        issues_missing=missing,
        superseded_by=newer,
        superseded_by_started_at=None if newer is None else found.started.get(newer),
        partial=partial_of(row, found, marks),
    )


def days_of(rows: list[RunRow]) -> set[date]:
    return {each.day for each in rows}


# One run as E1's table shows it, built from the stored run and what was gathered for the page.
