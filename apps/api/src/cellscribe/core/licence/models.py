from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime
from enum import StrEnum

from pydantic import AwareDatetime, BaseModel, ConfigDict


class LicenceState(StrEnum):
    VALID = "valid"
    EXPIRED = "expired"
    INVALID = "invalid"
    MISSING = "missing"


class LicencePayload(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)

    licence_id: str
    customer: str
    issued_at: AwareDatetime
    expires_at: AwareDatetime
    limits: dict[str, int]
    features: tuple[str, ...] = ()


@dataclass(frozen=True)
class LicenceStatus:
    state: LicenceState
    reason: str | None = None
    licence_id: str | None = None
    customer: str | None = None
    issued_at: datetime | None = None
    expires_at: datetime | None = None
    limits: dict[str, int] = field(default_factory=dict)
    features: tuple[str, ...] = ()

    @property
    def usable(self) -> bool:
        return self.state is LicenceState.VALID

    def limit(self, name: str) -> int | None:
        return self.limits.get(name)


# The licence payload as signed, its four states, and the status that the rest of the API reads.
