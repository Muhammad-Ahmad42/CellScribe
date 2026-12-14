from collections import defaultdict
from collections.abc import Mapping
from dataclasses import dataclass
from datetime import datetime
from statistics import median
from uuid import UUID

from cellscribe.modules.manager.schemas import PersonRef
from cellscribe.modules.manager.schemas_workload import LongestWait, WorkloadRow, WorkloadTotals
from cellscribe.modules.workflow.service import PendingItem

FORMER = "Former member"


@dataclass(frozen=True)
class OpenIssueFact:
    owner_id: UUID | None
    waiting_since: datetime
    has_note: bool


@dataclass
class Tally:
    issues: int = 0
    notes: int = 0
    approvals: int = 0
    oldest_issue: datetime | None = None
    oldest_approval: datetime | None = None


def older(first: datetime | None, second: datetime) -> datetime:
    return second if first is None or second < first else first


def median_minutes(values: list[int]) -> int | None:
    return round(median(values)) if values else None


def tally_issues(issues: list[OpenIssueFact]) -> dict[UUID | None, Tally]:
    found: dict[UUID | None, Tally] = defaultdict(Tally)
    for each in issues:
        mine = found[each.owner_id]
        mine.issues += 1
        mine.notes += int(each.has_note)
        mine.oldest_issue = older(mine.oldest_issue, each.waiting_since)
    return found


def tally_approvals(found: dict[UUID | None, Tally], pending: list[PendingItem]) -> None:
    for item in pending:
        for person in item.approvers:
            mine = found[person]
            mine.approvals += 1
            mine.oldest_approval = older(mine.oldest_approval, item.requested_at)


def longest(mine: Tally) -> LongestWait | None:
    options: list[LongestWait] = []
    if mine.oldest_issue is not None:
        options.append(LongestWait(since=mine.oldest_issue, kind="issue"))
    if mine.oldest_approval is not None:
        options.append(LongestWait(since=mine.oldest_approval, kind="approval"))
    return min(options, key=lambda each: each.since) if options else None


def row_of(
    person: UUID | None, mine: Tally, names: Mapping[UUID, str], turn: Mapping[UUID, int]
) -> WorkloadRow:
    ref = None if person is None else PersonRef(id=person, name=names.get(person, FORMER))
    return WorkloadRow(
        kind="person" if person is not None else "not_assigned",
        person=ref,
        open_issues=mine.issues,
        notes_waiting=mine.notes,
        approvals_waiting=mine.approvals,
        longest_wait=longest(mine),
        approval_turnaround_min=None if person is None else turn.get(person),
    )


def build_rows(
    issues: list[OpenIssueFact],
    pending: list[PendingItem],
    turnaround: Mapping[UUID, int],
    names: Mapping[UUID, str],
) -> list[WorkloadRow]:
    found = tally_issues(issues)
    tally_approvals(found, pending)
    people = [each for each in found if each is not None]
    rows = [row_of(each, found[each], names, turnaround) for each in people]
    if None in found and found[None].issues:
        rows.append(row_of(None, found[None], names, turnaround))
    return rows


def totals_of(issues: list[OpenIssueFact], pending: list[PendingItem], decided: list[int]) -> WorkloadTotals:
    return WorkloadTotals(
        open_issues=len(issues),
        unassigned_issues=len([each for each in issues if each.owner_id is None]),
        approvals_waiting=len(pending),
        oldest_approval_since=min((each.requested_at for each in pending), default=None),
        approval_turnaround_min=median_minutes(decided),
    )


# H2's counting: who holds which issues, notes and approvals, how long they have waited, the medians.
