from typing import Literal
from uuid import UUID

from pydantic import Field

from cellscribe.modules.admin.schemas import ContractModel

WithheldCode = Literal[
    "missing_capability",
    "last_workspace_admin",
    "own_account",
    "organisation_admin",
]


class PersonContact(ContractModel):
    id: UUID
    display_name: str = Field(min_length=1)
    email: str


class PersonRef(ContractModel):
    id: UUID
    name: str = Field(min_length=1)


class WorkspaceRef(ContractModel):
    id: UUID
    name: str = Field(min_length=1)


class RoleOption(ContractModel):
    key: str = Field(pattern=r"^[a-z]+(?:_[a-z]+)*$")
    label: str = Field(min_length=1)


class WithheldAction(ContractModel):
    action: str = Field(pattern=r"^[a-z]+(?:_[a-z]+)*$")
    code: WithheldCode
    reason: str = Field(min_length=1)
    required_roles: list[str]


def withheld(action: str, code: WithheldCode, reason: str) -> WithheldAction:
    return WithheldAction(action=action, code=code, reason=reason, required_roles=[])


# The small contract shapes the organisation routes share: a person, a workspace, a role, a withheld action.
