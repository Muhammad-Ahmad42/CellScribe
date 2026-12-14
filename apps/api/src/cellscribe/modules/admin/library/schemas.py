from datetime import datetime
from typing import Annotated, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, model_validator

from cellscribe.modules.admin.settings.withheld import WithheldAction

Parameter = Literal["tilt", "power", "handover_offset", "load_balancing", "carrier_aggregation"]
Cause = Annotated[str, StringConstraints(pattern=r"^[a-z0-9]+(?:_[a-z0-9]+)*$", max_length=64)]
Title = Annotated[str, StringConstraints(strip_whitespace=True, min_length=3, max_length=120)]
Owner = Annotated[str, StringConstraints(strip_whitespace=True, min_length=2, max_length=80)]
Reference = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]


class Strict(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")


class Hint(Strict):
    parameter: Parameter
    text: str = Field(min_length=1, max_length=200)


class PersonRef(Strict):
    id: UUID
    name: str = Field(min_length=1)


class LibraryAction(Strict):
    id: UUID
    cause_code: str
    title: str
    owner: str
    reference: str | None
    hints: list[Hint]
    written_by: PersonRef
    created_at: datetime
    updated_by: PersonRef | None
    updated_at: datetime | None
    retired_at: datetime | None
    retired_by: PersonRef | None
    version: int = Field(ge=1)
    allowed_actions: list[Literal["edit", "retire"]]
    withheld_actions: list[WithheldAction]


class LibraryActionList(Strict):
    data: list[LibraryAction]
    truncated: bool
    withheld_actions: list[WithheldAction]


class LibraryActionCreate(Strict):
    cause_code: Cause
    title: Title
    owner: Owner
    reference: Reference | None
    hints: list[Hint] = Field(max_length=5)


class LibraryActionUpdate(Strict):
    cause_code: Cause | None = None
    title: Title | None = None
    owner: Owner | None = None
    reference: Reference | None = None
    hints: list[Hint] | None = Field(default=None, max_length=5)

    @model_validator(mode="after")
    def _something(self) -> "LibraryActionUpdate":
        if not self.model_fields_set:
            raise ValueError("send at least one field")
        return self


# J13's models: an action with its hints, the library, and the add and edit bodies.
