from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import Field

from cellscribe.modules.manager.schemas import (
    CellRef,
    KpiRef,
    PartialMark,
    PersonRef,
    StaleMark,
    Strict,
    WithheldAction,
)

Severity = Literal["critical", "major", "minor"]
TriageState = Literal["new", "assigned", "watching", "dismissed"]
TriageAction = Literal["assign", "watch", "unwatch", "dismiss"]


class LongestWait(Strict):
    since: datetime
    kind: Literal["issue", "approval"]


class WorkloadRow(Strict):
    kind: Literal["person", "not_assigned"]
    person: PersonRef | None
    open_issues: int = Field(ge=0)
    notes_waiting: int = Field(ge=0)
    approvals_waiting: int = Field(ge=0)
    longest_wait: LongestWait | None
    approval_turnaround_min: int | None = Field(ge=0)


class WorkloadTotals(Strict):
    open_issues: int = Field(ge=0)
    unassigned_issues: int = Field(ge=0)
    approvals_waiting: int = Field(ge=0)
    oldest_approval_since: datetime | None
    approval_turnaround_min: int | None = Field(ge=0)


class TeamWorkload(Strict):
    rows: list[WorkloadRow]
    totals: WorkloadTotals
    window_days: Literal[14]
    partial: PartialMark | None
    stale: StaleMark | None
    allowed_actions: list[Literal["reassign"]]
    withheld_actions: list[WithheldAction]
    checked_at: datetime


class IssueTriage(Strict):
    issue_id: UUID
    state: TriageState
    assignee: PersonRef | None
    dismiss_reason: Literal["known_outage", "planned_work", "data_error"] | None
    version: int = Field(ge=1)
    allowed_actions: list[TriageAction]
    withheld_actions: list[WithheldAction]


class QueueIssue(Strict):
    issue_id: UUID
    cell: CellRef
    kpi: KpiRef
    severity: Severity
    waiting_since: datetime
    triage: IssueTriage


class WorkloadQueuePage(Strict):
    data: list[QueueIssue]
    next_cursor: str | None = Field(min_length=1)
    total: int = Field(ge=0)
    person: PersonRef | None


# The contract's TeamWorkload and WorkloadQueuePage: H2's people, totals and one person's open issues.
