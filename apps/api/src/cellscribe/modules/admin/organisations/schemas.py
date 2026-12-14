from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, model_validator

from cellscribe.modules.admin.organisations.shared import WithheldAction
from cellscribe.modules.admin.schemas import ContractModel

OrganisationKind = Literal["operator", "msp"]
LoadState = Literal[
    "analysed", "analysing", "analysis_failed", "load_failed", "partial", "not_arrived", "stale"
]
NAME = r"^\S.*\S$"


class Organisation(ContractModel):
    id: UUID
    name: str = Field(min_length=1)
    kind: OrganisationKind | None
    country: str | None = Field(pattern=r"^[A-Z]{2}$")
    version: int = Field(ge=1)
    workspace_count: int = Field(ge=0)
    mailbox_domain: str


class OrganisationUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)

    name: str | None = Field(default=None, min_length=2, max_length=120, pattern=NAME)
    kind: OrganisationKind | None = None
    country: str | None = Field(default=None, pattern=r"^[A-Z]{2}$")

    @model_validator(mode="after")
    def at_least_one(self) -> "OrganisationUpdate":
        if not self.model_fields_set:
            raise ValueError("send at least one field")
        return self


class WorkspaceLoadBrief(ContractModel):
    state: LoadState
    day: date | None
    finished_at: datetime | None
    files_loaded: int | None
    files_expected: int | None
    last_day: date | None


class OrganisationWorkspace(ContractModel):
    id: UUID
    name: str = Field(min_length=1)
    operator_name: str = Field(min_length=1)
    region: str = Field(min_length=1)
    time_zone: str = Field(min_length=1)
    people_count: int = Field(ge=0)
    admin_count: int = Field(ge=0)
    is_member: bool
    load: WorkspaceLoadBrief | None
    load_unavailable: Literal["not_member", "error"] | None
    allowed_actions: list[Literal["assign_me_admin"]]
    withheld_actions: list[WithheldAction]


class OrganisationWorkspacePage(ContractModel):
    data: list[OrganisationWorkspace]
    next_cursor: str | None = Field(min_length=1)


class WorkspaceCreate(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)

    name: str = Field(min_length=2, max_length=80, pattern=NAME)
    operator_name: str = Field(min_length=2, max_length=120, pattern=NAME)
    region: str = Field(min_length=2, max_length=80, pattern=NAME)
    time_zone: str = Field(min_length=1)
    mailbox_local_part: str = Field(min_length=3, max_length=40, pattern=r"^[a-z0-9][a-z0-9.-]*[a-z0-9]$")


class WorkspaceId(ContractModel):
    id: UUID


class MailboxAddress(ContractModel):
    address: str


class WorkspaceCreated(ContractModel):
    workspace: WorkspaceId
    mailbox: MailboxAddress


class WorkspaceAdminRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)

    user_id: UUID


# The contract's organisation, workspace row, workspace create and admin request shapes.
