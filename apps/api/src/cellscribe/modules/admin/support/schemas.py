from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

GrantState = Literal["active", "expired", "ended"]
GrantAction = Literal["extend", "end"]
Duration = Literal[24, 72, 168]


class Strict(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")


class SupportPerson(Strict):
    id: UUID
    display_name: str = Field(min_length=1)
    team_label: str = Field(min_length=1)


class SupportStaff(Strict):
    mode: Literal["available", "none_set_up", "air_gapped"]
    people: list[SupportPerson]


class PersonRef(Strict):
    id: UUID
    name: str = Field(min_length=1)


class WithheldAction(Strict):
    action: GrantAction | Literal["grant"]
    code: Literal["missing_capability"]
    reason: str = Field(min_length=1)
    required_roles: list[str]


class SupportGrant(Strict):
    id: UUID
    grantee: SupportPerson
    granted_by: PersonRef
    reason: str = Field(min_length=10, max_length=500)
    starts_at: datetime
    ends_at: datetime
    state: GrantState
    revoked_at: datetime | None
    revoked_by: PersonRef | None
    last_used_at: datetime | None
    version: int = Field(ge=1)
    allowed_actions: list[GrantAction]
    withheld_actions: list[WithheldAction]


class SupportGrantPage(Strict):
    data: list[SupportGrant]
    next_cursor: str | None = Field(min_length=1)
    withheld_actions: list[WithheldAction]


class SupportGrantCreate(Strict):
    grantee_id: UUID
    reason: str = Field(min_length=10, max_length=500)
    duration_hours: Duration


class SupportGrantExtend(Strict):
    duration_hours: Duration


# The contract's support grant schemas: a grant with its state and actions, a page, and the two write bodies.
