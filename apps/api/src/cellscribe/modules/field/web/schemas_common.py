from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

SEMVER = r"^[0-9]+\.[0-9]+\.[0-9]+$"
TestKind = Literal["download", "upload", "latency", "web"]
Where = Literal["points", "route"]
VisitKind = Literal["issue", "complaint", "change", "site"]
VisitState = Literal["not_assigned", "assigned", "in_progress", "done"]
Phase = Literal["before", "after"] | None
Upload = Literal["receiving", "complete"]
Rat = Literal["NR", "LTE", "UMTS", "GSM"]


class Strict(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")


class PersonRef(Strict):
    id: UUID
    name: str = Field(min_length=1)


class WithheldAction(Strict):
    action: str = Field(pattern=r"^[a-z]+(?:_[a-z]+)*$")
    code: Literal["missing_capability", "has_sessions", "nothing_arrived", "assigned_elsewhere"]
    reason: str = Field(min_length=1)
    required_roles: list[str]


class MemberList(Strict):
    data: list[PersonRef] = Field(max_length=200)
    truncated: bool


class TestPlan(Strict):
    id: UUID
    name: str = Field(min_length=1)


class TestPlanList(Strict):
    data: list[TestPlan]


class CellRef(Strict):
    id: int = Field(ge=1)
    name: str = Field(min_length=1)


# The field web contract's shared types: people, withheld actions, test plans and the small enums.
