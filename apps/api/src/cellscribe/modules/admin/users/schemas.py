from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import Field

from cellscribe.modules.admin.memberships.schemas import EnrolledDevice
from cellscribe.modules.admin.organisations.shared import PersonRef, WithheldAction
from cellscribe.modules.admin.schemas import ContractModel


class UserMembership(ContractModel):
    workspace_id: UUID
    workspace_name: str = Field(min_length=1)
    role: str = Field(min_length=1)


class ApproverDuty(ContractModel):
    workspace_id: UUID
    workspace_name: str = Field(min_length=1)
    item_types: list[str] = Field(min_length=1)


class OrganisationUser(ContractModel):
    id: UUID
    display_name: str = Field(min_length=1)
    email: str
    is_org_admin: bool
    memberships: list[UserMembership]
    state: Literal["active", "deactivated"]
    deactivated_at: datetime | None
    deactivated_by: PersonRef | None
    devices: list[EnrolledDevice]
    approver_duties: list[ApproverDuty]
    allowed_actions: list[Literal["deactivate", "reactivate"]]
    withheld_actions: list[WithheldAction]


class OrganisationUserPage(ContractModel):
    data: list[OrganisationUser]
    next_cursor: str | None = Field(min_length=1)
    total: int = Field(ge=0)


# The contract's OrganisationUser, its membership and approver duty lines, and the page with a total.
