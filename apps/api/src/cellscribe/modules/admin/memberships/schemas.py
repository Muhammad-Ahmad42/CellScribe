from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from cellscribe.modules.admin.organisations.shared import (
    PersonContact,
    RoleOption,
    WithheldAction,
    WorkspaceRef,
)
from cellscribe.modules.admin.schemas import ContractModel

ROLE_KEY = r"^[a-z]+(?:_[a-z]+)*$"


class EnrolledDevice(ContractModel):
    model: str = Field(min_length=1)
    last_synced_at: datetime | None


class Membership(ContractModel):
    id: UUID
    user: PersonContact
    workspace: WorkspaceRef
    role: RoleOption
    started_at: datetime | None
    version: str = Field(pattern=r"^[0-9]+$")
    devices: list[EnrolledDevice]
    allowed_actions: list[Literal["change_role", "end"]]
    withheld_actions: list[WithheldAction]


class MembershipPage(ContractModel):
    data: list[Membership]
    next_cursor: str | None = Field(min_length=1)


class MembershipCreate(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)

    workspace_id: UUID
    user_id: UUID
    role: str = Field(pattern=ROLE_KEY, max_length=40)


class MembershipUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)

    role: str = Field(pattern=ROLE_KEY, max_length=40)


class MembershipEnded(ContractModel):
    id: UUID
    ended_at: datetime
    devices_revoked: int = Field(ge=0)


class WorkspaceRoleOptions(ContractModel):
    id: UUID
    name: str = Field(min_length=1)
    role_options: list[RoleOption] = Field(min_length=1)


class MembershipOptions(ContractModel):
    workspaces: list[WorkspaceRoleOptions]


class MembershipCandidates(ContractModel):
    data: list[PersonContact]


# The contract's membership shapes: the row, its page, create and update bodies, ended, options, candidates.
