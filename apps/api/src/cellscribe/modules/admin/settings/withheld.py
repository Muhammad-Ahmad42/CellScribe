from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from cellscribe.core.access.checks import role_list_text
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.authz.registry import required_roles_text


class WithheldAction(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")

    action: str
    code: Literal["missing_capability"]
    reason: str = Field(min_length=1)
    required_roles: list[str]


def missing_capability(action: str, capability: Capability, what: str) -> WithheldAction:
    roles = required_roles_text(capability)
    reason = f"{role_list_text(roles)} can {what}."
    return WithheldAction(action=action, code="missing_capability", reason=reason, required_roles=list(roles))


def zone_withheld() -> WithheldAction:
    roles = required_roles_text(Capability.WORKSPACES_MANAGE)
    return WithheldAction(
        action="edit_time_zone",
        code="missing_capability",
        reason="Set by your organisation admin.",
        required_roles=list(roles),
    )


# The withheld-action model shared by the admin parts: a missing capability with its reason and roles.
