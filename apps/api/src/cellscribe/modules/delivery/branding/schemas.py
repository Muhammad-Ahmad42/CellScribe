from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

BRANDING_NAME = r"^\S(?:.*\S)?$"


class Strict(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid", regex_engine="python-re")


class PersonRef(Strict):
    id: UUID
    name: str = Field(min_length=1)


class WithheldAction(Strict):
    action: Literal["edit"]
    code: Literal["missing_capability"]
    reason: str = Field(min_length=1)
    required_roles: list[str]


class BrandingLogo(Strict):
    file_name: str = Field(min_length=1)
    media_type: Literal["image/png", "image/jpeg"]
    width_px: int = Field(ge=1, le=2000)
    height_px: int = Field(ge=80, le=2000)
    size_bytes: int = Field(ge=1, le=2_000_000)
    uploaded_at: datetime
    uploaded_by: PersonRef


class Branding(Strict):
    display_name: str = Field(min_length=2, max_length=120)
    logo_url: str | None = Field(pattern=r"^/v1/workspaces/[^/]+/branding/logo(\?version=[0-9]+)?$")
    logo: BrandingLogo | None
    version: int = Field(ge=1)
    allowed_actions: list[Literal["edit"]]
    withheld_actions: list[WithheldAction]


class BrandingUpdate(Strict):
    display_name: str = Field(min_length=2, max_length=120, pattern=BRANDING_NAME)


# The contract's Branding, BrandingLogo and BrandingUpdate: the name and logo on reports with their version.
