from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from cellscribe.core.authz.capabilities import Capability

START_ROUTE = r"^/(?![/\\])[^\\\s]*$"


class ContractModel(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)


class MeUser(ContractModel):
    id: UUID
    display_name: str = Field(min_length=1)
    email: str
    locale: str = Field(min_length=2)


class MeOrganisation(ContractModel):
    id: UUID
    name: str = Field(min_length=1)
    is_admin: bool
    capabilities: list[Capability]
    flags: dict[str, bool]


class MeWorkspace(ContractModel):
    model_config = ConfigDict(extra="forbid", frozen=True, regex_engine="python-re")

    id: UUID
    organisation_id: UUID
    name: str = Field(min_length=1)
    time_zone: str = Field(min_length=1)
    role: str = Field(min_length=1)
    capabilities: list[Capability]
    assigned_only: bool
    flags: dict[str, bool]
    start_route: str = Field(pattern=START_ROUTE)


class MeSupportGrant(ContractModel):
    workspace_id: UUID
    organisation_id: UUID
    workspace_name: str = Field(min_length=1)
    ends_at: datetime


class MeUpdate(ContractModel):
    display_name: str = Field(min_length=2, max_length=80, pattern=r"^\S(?:.*\S)?$")


class Me(ContractModel):
    user: MeUser
    organisations: list[MeOrganisation]
    workspaces: list[MeWorkspace]
    support_grants: list[MeSupportGrant]


# The GET /v1/me body as the contract's Me, MeUser, MeOrganisation and MeWorkspace schemas give it.
