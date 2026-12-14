from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.authz.grants import GRANTS
from cellscribe.core.authz.roles import role_text


class Strict(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")


class JobRef(Strict):
    id: str = Field(max_length=20, pattern=r"^[0-9]+$")


class WithheldAction(Strict):
    action: str = Field(pattern=r"^[a-z]+(?:_[a-z]+)*$")
    code: Literal["missing_capability", "nothing_arrived"]
    reason: str = Field(min_length=1)
    required_roles: list[str]


def roles_for(capability: Capability) -> list[str]:
    return sorted(role_text(role) for role in GRANTS[capability].roles)


def withheld(action: str, capability: Capability, reason: str) -> WithheldAction:
    return WithheldAction(
        action=action, code="missing_capability", reason=reason, required_roles=roles_for(capability)
    )


# Models shared by the settings routes: a job reference and an action withheld for a missing capability.
