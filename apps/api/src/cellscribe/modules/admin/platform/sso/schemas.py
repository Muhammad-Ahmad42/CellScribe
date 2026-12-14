from datetime import datetime
from typing import Annotated, Literal
from uuid import UUID

from pydantic import Field, StringConstraints

from cellscribe.modules.admin.organisations.shared import RoleOption, WorkspaceRef
from cellscribe.modules.admin.schemas import ContractModel

DOMAIN = r"^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$"
Protocol = Literal["oidc", "saml"]


class SsoTest(ContractModel):
    result: Literal["passed", "failed"]
    tested_at: datetime
    reason: str | None = Field(min_length=1, max_length=200)
    group_count: int | None = Field(ge=0)


class SsoMapping(ContractModel):
    group: str = Field(min_length=1, max_length=256)
    role: RoleOption
    workspace: WorkspaceRef


class SsoSettings(ContractModel):
    enabled: bool
    protocol: Protocol
    provider_url: str | None
    client_id: str | None = Field(min_length=1)
    secret_set: bool
    redirect_url: str
    domains: list[str]
    mappings: list[SsoMapping]
    role_options: list[RoleOption]
    workspace_options: list[WorkspaceRef]
    last_test: SsoTest | None
    version: int = Field(ge=1)


class SsoMappingUpdate(ContractModel):
    group: str = Field(min_length=1, max_length=256)
    role: str = Field(pattern=r"^[a-z]+(?:_[a-z]+)*$", max_length=64)
    workspace_id: UUID


class SsoSettingsUpdate(ContractModel):
    enabled: bool
    protocol: Protocol
    provider_url: str | None = Field(max_length=2048)
    client_id: str | None = Field(min_length=1, max_length=255)
    client_secret: str | None = Field(default=None, min_length=1, max_length=1024, repr=False)
    domains: list[Annotated[str, StringConstraints(pattern=DOMAIN, min_length=3, max_length=253)]] = Field(
        max_length=20
    )
    mappings: list[SsoMappingUpdate] = Field(max_length=200)


class SsoTestRequest(ContractModel):
    protocol: Protocol
    provider_url: str = Field(max_length=2048)
    client_id: str | None = Field(min_length=1, max_length=255)
    client_secret: str | None = Field(default=None, min_length=1, max_length=1024, repr=False)


# The company sign-in shapes of J5: the settings read back, the whole form on save, and the test request.
