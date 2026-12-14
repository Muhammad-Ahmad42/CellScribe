from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.authz.registry import required_roles_text
from cellscribe.core.problems import ProblemType

CODE = r"^[a-z0-9]+(?:_[a-z0-9]+)*$"
FORMER = "Former member"
VERIFICATION_RUNNING = ProblemType("/problems/verification-running", "Already running", 409)


class Strict(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid", populate_by_name=True, serialize_by_alias=True)


class PersonRef(Strict):
    id: UUID
    name: str = Field(min_length=1)


class CellRef(Strict):
    id: int = Field(ge=1)
    name: str = Field(min_length=1)


class KpiRef(Strict):
    code: str = Field(pattern=CODE)
    name: str = Field(min_length=1)
    unit: str = Field(min_length=1)
    better: Literal["higher", "lower"]


class Acceptance(Strict):
    by: PersonRef
    at: datetime


class JobRef(Strict):
    id: str = Field(max_length=20, pattern=r"^[0-9]+$")


class WithheldAction(Strict):
    action: str
    code: Literal["missing_capability"]
    reason: str = Field(min_length=1)
    required_roles: list[str]


def withheld(action: str, capability: Capability, reason: str) -> WithheldAction:
    roles = list(required_roles_text(capability))
    return WithheldAction(action=action, code="missing_capability", reason=reason, required_roles=roles)


def person(names: dict[UUID, str], user: UUID | None) -> PersonRef | None:
    return None if user is None else PersonRef(id=user, name=names.get(user) or FORMER)


# Shapes the change reads share: people, cells, KPIs, an acceptance, a job link and a withheld action.
