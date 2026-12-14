from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from cellscribe.modules.workflow.schemas import PersonRef, Strict, Type, WithheldAction


class ApproverGroup(Strict):
    subject_type: Type
    label: str
    default_label: str
    people: list[PersonRef]
    editable: bool


class Approvers(Strict):
    groups: list[ApproverGroup]
    complaint_assignees: list[PersonRef]
    version: int = Field(ge=1)
    allowed_actions: list[Literal["edit"]]
    withheld_actions: list[WithheldAction]


class Row(BaseModel):
    model_config = ConfigDict(extra="forbid")

    subject_type: Type
    user_ids: list[UUID] = Field(max_length=20)


class ApproversUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    rows: list[Row] = Field(max_length=20)
    complaint_assignees: list[UUID] = Field(max_length=20)


class Candidate(Strict):
    user_id: UUID
    name: str
    role_label: str


class Candidates(Strict):
    data: list[Candidate]


# The approvers read and write models of J10: the form, one row per type, and the people who may be named.
