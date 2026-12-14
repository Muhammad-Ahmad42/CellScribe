from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, model_validator

from cellscribe.modules.workflow.service import Approval

NoteState = Literal["waiting", "approved", "rejected", "expired", "none"]
AllowedAction = Literal["edit", "approve", "reject", "select_actions"]
FACT_ID = r"^[a-z_]+\.[A-Za-z0-9_-]+$"


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid")


class TextSegment(Strict):
    text: str = Field(min_length=1)


class FigureBody(Strict):
    text: str = Field(min_length=1)
    fact_id: str = Field(pattern=FACT_ID)
    check: Literal["match", "held"]


class FigureSegment(Strict):
    figure: FigureBody


class Author(Strict):
    kind: Literal["model", "person"]
    name: str = Field(min_length=1)
    user_id: UUID | None


class Mismatch(Strict):
    figure: str = Field(min_length=1)
    source_value: str | None = Field(min_length=1)


class NumberCheck(Strict):
    matched: int = Field(ge=0)
    total: int = Field(ge=0)
    mismatches: list[Mismatch]


class FallbackFact(Strict):
    label: str = Field(min_length=1)
    value: float | None
    unit: str = Field(min_length=1)
    fact_id: str = Field(pattern=FACT_ID)


class Fallback(Strict):
    sentence: str = Field(min_length=1)
    facts: list[FallbackFact] = Field(min_length=1)


class SuggestedAction(Strict):
    id: UUID
    title: str = Field(min_length=1)
    owner: str = Field(min_length=1)
    reference: str | None = Field(min_length=1)
    selected: bool
    allowed: bool
    reason: str | None = Field(min_length=1)


class WithheldAction(Strict):
    action: str = Field(pattern=r"^[a-z]+(?:_[a-z]+)*$")
    code: Literal[
        "missing_capability", "assigned_elsewhere", "superseded", "figure_held", "author_cannot_approve"
    ]
    reason: str = Field(min_length=1)
    required_roles: list[str]


class Note(Strict):
    id: UUID
    issue_id: UUID
    version: int = Field(ge=1)
    state: NoteState
    none_reason: Literal["not_enough_data", "minor"] | None
    body: list[TextSegment | FigureSegment]
    written_by: Author
    written_at: datetime
    number_check: NumberCheck
    data_used: list[str]
    not_checked: list[str]
    fallback: Fallback | None
    approval: Approval | None = None
    actions: list[SuggestedAction]
    allowed_actions: list[AllowedAction]
    withheld_actions: list[WithheldAction]


class NoteUpdate(Strict):
    text: str | None = Field(default=None, min_length=1, max_length=4000)
    action_ids: list[UUID] | None = None
    add_answer: UUID | None = None

    @model_validator(mode="after")
    def _one(self) -> "NoteUpdate":
        given = [each for each in (self.text, self.action_ids, self.add_answer) if each is not None]
        if len(given) != 1:
            raise ValueError("send exactly one of text, action_ids or add_answer")
        return self


class NoteSummary(Strict):
    matched: int = Field(ge=0)
    total: int = Field(ge=0)
    held_back: int = Field(ge=0)


class NoteListItem(Strict):
    id: UUID
    issue_id: UUID
    cell_name: str = Field(min_length=1)
    kpi_short_name: str = Field(min_length=1)
    number_check: NoteSummary
    approver_name: str | None
    waiting_for_you: bool
    requested_at: datetime | None


class NotePage(Strict):
    checked_at: datetime
    data: list[NoteListItem]
    next_cursor: str | None = Field(min_length=1)


# The ai routes' Pydantic models, as the contract names them: a note, its update, and a page of notes.
