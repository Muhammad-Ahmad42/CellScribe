from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import Field

from cellscribe.modules.admin.organisations.shared import PersonRef
from cellscribe.modules.admin.schemas import ContractModel
from cellscribe.modules.admin.settings.withheld import WithheldAction

SCOPE_PATTERN = r"^[a-z]+(?:_[a-z]+)*:[a-z]+(?:_[a-z]+)*$"


class ApiKeyScope(ContractModel):
    scope: str = Field(pattern=SCOPE_PATTERN, max_length=64)
    label: str = Field(min_length=1)


class ApiKeyScopeList(ContractModel):
    data: list[ApiKeyScope] = Field(min_length=1)
    max_expiry_days: int = Field(ge=1)


class ApiKey(ContractModel):
    id: UUID
    name: str = Field(min_length=1, max_length=100)
    scopes: list[ApiKeyScope] = Field(min_length=1)
    expires_at: datetime
    state: Literal["active", "expired"]
    created_by: PersonRef | None
    created_at: datetime
    allowed_actions: list[Literal["revoke"]]
    withheld_actions: list[WithheldAction]


class ApiKeyPage(ContractModel):
    data: list[ApiKey]
    next_cursor: str | None
    allowed_actions: list[Literal["create"]]
    withheld_actions: list[WithheldAction]


class ApiKeyCreate(ContractModel):
    name: str = Field(min_length=1, max_length=100)
    scopes: list[str] = Field(min_length=1, max_length=20)
    expires_on: date


class ApiKeyCreated(ContractModel):
    key: ApiKey
    secret: str | None = Field(min_length=32)


# The request and answer shapes of J15's integration keys, as the contract fixes them.
