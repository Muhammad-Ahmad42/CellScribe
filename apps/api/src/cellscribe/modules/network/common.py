from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.authz.registry import required_roles_text

CODE = r"^[a-z0-9]+(?:_[a-z0-9]+)*$"
GroupKind = Literal["region", "cluster", "vendor", "custom"]
Filter = Literal["group", "band", "severity", "kpi", "cause", "signature"]


class Strict(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid", populate_by_name=True, serialize_by_alias=True)


class GroupRef(Strict):
    id: UUID
    name: str = Field(min_length=1)
    kind: GroupKind


class KpiRef(Strict):
    code: str = Field(pattern=CODE)
    name: str = Field(min_length=1)
    unit: str = Field(min_length=1)
    better: Literal["higher", "lower"]


class WithheldAction(Strict):
    action: str
    code: Literal["missing_capability"]
    reason: str = Field(min_length=1)
    required_roles: list[str]


def withheld(action: str, capability: Capability, reason: str) -> WithheldAction:
    roles = list(required_roles_text(capability))
    return WithheldAction(action=action, code="missing_capability", reason=reason, required_roles=roles)


# Shapes the network reads share: a group, a KPI, a withheld action and the filters a read may drop.
