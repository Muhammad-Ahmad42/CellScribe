from typing import Annotated, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, StringConstraints

from cellscribe.modules.admin.settings.withheld import WithheldAction

Trimmed = Annotated[str, StringConstraints(strip_whitespace=True)]
SettingsAction = Literal["edit_details", "edit_time_zone", "edit_limits"]


class WorkspaceSettings(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")

    id: UUID
    name: str = Field(min_length=2, max_length=80)
    operator_name: str = Field(max_length=120)
    region: str = Field(max_length=80)
    time_zone: str = Field(min_length=1, max_length=64)
    data_health_threshold: int = Field(ge=0, le=100)
    stale_after_hours: int = Field(ge=24, le=72)
    version: int = Field(ge=1)
    allowed_actions: list[SettingsAction]
    withheld_actions: list[WithheldAction]


class WorkspaceSettingsUpdate(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")

    name: Trimmed | None = Field(default=None, min_length=2, max_length=80)
    operator_name: Trimmed | None = Field(default=None, min_length=2, max_length=120)
    region: Trimmed | None = Field(default=None, min_length=2, max_length=80)
    time_zone: str | None = Field(default=None, min_length=1, max_length=64)
    data_health_threshold: int | None = Field(default=None, ge=0, le=100)
    stale_after_hours: int | None = Field(default=None, ge=24, le=72)


# J6's read and write models, as the contract shapes them.
