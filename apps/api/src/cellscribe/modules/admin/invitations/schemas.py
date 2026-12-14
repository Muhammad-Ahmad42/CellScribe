from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from cellscribe.modules.admin.memberships.schemas import ROLE_KEY
from cellscribe.modules.admin.organisations.shared import PersonRef, WithheldAction
from cellscribe.modules.admin.schemas import ContractModel

InvitationState = Literal["waiting", "joined", "expired", "withdrawn"]


class Invitation(ContractModel):
    id: UUID
    workspace_id: UUID
    workspace_name: str = Field(min_length=1)
    email: str
    role: str = Field(min_length=1)
    state: InvitationState
    created_at: datetime
    expires_at: datetime
    accepted_at: datetime | None
    revoked_at: datetime | None


class OrganisationInvitation(Invitation):
    invited_by: PersonRef
    allowed_actions: list[Literal["resend", "withdraw"]]
    withheld_actions: list[WithheldAction]


class OrganisationInvitationPage(ContractModel):
    data: list[OrganisationInvitation]
    next_cursor: str | None = Field(min_length=1)
    total: int = Field(ge=0)


class WorkspaceInvitationPage(ContractModel):
    data: list[Invitation]
    next_cursor: str | None = Field(min_length=1)
    withheld_actions: list[WithheldAction]


class InvitationRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)

    email: str = Field(max_length=254, pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
    role: str = Field(pattern=ROLE_KEY)
    workspace_ids: list[UUID] = Field(min_length=1)


class InvitationsSend(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)

    invitations: list[InvitationRequest] = Field(min_length=1, max_length=20)


class InvitationsSent(ContractModel):
    data: list[Invitation] = Field(min_length=1)


class InvitationToken(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)

    token: str


class InvitationPreview(ContractModel):
    inviter_name: str | None = Field(min_length=1)
    organisation_name: str = Field(min_length=1)
    workspace_name: str | None = Field(min_length=1)
    role: str | None = Field(min_length=1)
    email: str
    account_exists: bool


class InvitationAccepted(ContractModel):
    joined: Literal["workspace", "organisation"]
    organisation_id: UUID
    workspace_id: UUID | None


# The contract's invitation shapes: the row, its pages, the send body and result, preview and accept.
