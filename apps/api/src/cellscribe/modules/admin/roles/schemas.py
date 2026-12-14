from typing import Literal

from pydantic import Field

from cellscribe.core.authz.capabilities import Capability
from cellscribe.modules.admin.schemas import ContractModel

RoleScope = Literal["organisation", "workspace"]
RoleAccess = Literal["allowed", "limited", "none"]


class RoleSummary(ContractModel):
    key: str = Field(pattern=r"^[a-z]+(?:_[a-z]+)*$")
    label: str = Field(min_length=1)
    scope: RoleScope
    can: str = Field(min_length=1)
    cannot: str = Field(min_length=1)


class AccessCell(ContractModel):
    access: RoleAccess
    limit_label: str | None = Field(min_length=1)


class PermissionRow(ContractModel):
    capability: Capability
    label: str = Field(min_length=1)
    cells: list[AccessCell]


class PermissionGroup(ContractModel):
    label: str = Field(min_length=1)
    rows: list[PermissionRow] = Field(min_length=1)


class IntegrationKeyLine(ContractModel):
    label: str = Field(min_length=1)
    can: str = Field(min_length=1)
    cannot: str = Field(min_length=1)


class RoleTable(ContractModel):
    roles: list[RoleSummary] = Field(min_length=1)
    groups: list[PermissionGroup]
    integration_keys: IntegrationKeyLine | None


# The contract's RoleTable: roles, permission groups with one cell per role, and the integration-key line.
