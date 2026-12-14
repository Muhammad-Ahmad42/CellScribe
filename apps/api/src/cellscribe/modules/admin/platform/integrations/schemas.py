from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import Field

from cellscribe.modules.admin.schemas import ContractModel
from cellscribe.modules.admin.settings.withheld import WithheldAction

Kind = Literal["servicenow", "jira_service_management", "other_ticketing", "microsoft_teams", "slack"]
Category = Literal["ticketing", "chat"]
Status = Literal["connected", "needs_attention", "not_tested"]


class Integration(ContractModel):
    id: UUID
    kind: Kind
    category: Category
    name: str = Field(min_length=1, max_length=120)
    status: Status
    last_tested_at: datetime | None
    last_failure: str | None = Field(min_length=1, max_length=300)
    secret_set: bool
    allowed_actions: list[Literal["test"]]
    withheld_actions: list[WithheldAction]


class IntegrationField(ContractModel):
    key: Literal["address", "account", "client_id", "channel", "secret"]
    label: str = Field(min_length=1)
    secret: bool


class IntegrationKindOption(ContractModel):
    kind: Kind
    category: Category
    label: str = Field(min_length=1)
    fields: list[IntegrationField] = Field(min_length=1)


class IntegrationList(ContractModel):
    data: list[Integration]
    kind_options: list[IntegrationKindOption]
    allowed_actions: list[Literal["connect"]]
    withheld_actions: list[WithheldAction]


class IntegrationCreate(ContractModel):
    kind: Kind
    name: str = Field(min_length=1, max_length=120)
    address: str | None = Field(min_length=1, max_length=2048)
    account: str | None = Field(min_length=1, max_length=255)
    client_id: str | None = Field(min_length=1, max_length=255)
    channel: str | None = Field(min_length=1, max_length=255)
    secret: str | None = Field(min_length=1, max_length=4096, repr=False)


# The connection shapes of J15: what the admin sees, the kinds and fields on offer, and the connect body.
