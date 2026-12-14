from typing import Literal
from uuid import UUID

from pydantic import Field

from cellscribe.core.problems import Problem
from cellscribe.modules.analysis.v1.shared import PersonRef, Strict, WithheldAction

TriageState = Literal["new", "assigned", "watching", "dismissed"]
DismissReason = Literal["known_outage", "planned_work", "data_error"]
TriageAction = Literal["assign", "watch", "unwatch", "dismiss"]


class IssueTriage(Strict):
    issue_id: UUID
    state: TriageState
    assignee: PersonRef | None
    dismiss_reason: DismissReason | None
    version: int = Field(ge=1)
    allowed_actions: list[TriageAction]
    withheld_actions: list[WithheldAction]


class EpisodeTriage(Strict):
    state: TriageState
    assignee: PersonRef | None
    allowed_actions: list[TriageAction]
    withheld_actions: list[WithheldAction]


class IssueTriageUpdate(Strict):
    state: TriageState
    assignee_id: UUID | None
    dismiss_reason: DismissReason | None


class TriageItem(Strict):
    issue_id: UUID
    version: int = Field(ge=1)


class IssueTriageBatch(Strict):
    items: list[TriageItem] = Field(max_length=100)
    episode_ids: list[UUID] = Field(max_length=25)
    change: IssueTriageUpdate


class IssueTriageResult(Strict):
    issue_id: UUID
    episode_id: UUID | None
    outcome: Literal["done", "failed"]
    triage: IssueTriage | None
    problem: Problem | None


class IssueTriageResults(Strict):
    done: int = Field(ge=0)
    failed: int = Field(ge=0)
    results: list[IssueTriageResult]


class AssigneeList(Strict):
    data: list[PersonRef] = Field(max_length=200)
    truncated: bool


# The contract's triage models: an issue's and an episode's triage, its write, the bulk call, the assignees.
