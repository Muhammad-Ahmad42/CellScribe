from datetime import date
from typing import Annotated, Literal, Self
from uuid import UUID

from pydantic import Field, model_validator

from cellscribe.modules.field.web.schemas_common import Rat, Strict, WithheldAction

GroupKind = Literal["region", "cluster", "vendor", "custom"]
Action = Literal["import", "correct"]


class SiteOut(Strict):
    id: UUID
    code: str = Field(min_length=1)
    lat: float | None
    lon: float | None


class GroupOut(Strict):
    id: UUID
    name: str = Field(min_length=1)
    kind: GroupKind


class CellRow(Strict):
    id: int = Field(ge=1)
    name: str = Field(min_length=1)
    rat: Rat
    band: str | None
    pci: int | None
    eci: int | None
    nci: int | None
    arfcn: int | None
    sector: int | None
    azimuth_deg: int | None
    site: SiteOut | None
    region: GroupOut | None
    cluster: GroupOut | None
    neighbour_count: int = Field(ge=0)
    first_seen: date
    last_seen: date
    version: int = Field(ge=1)


class CellPage(Strict):
    data: list[CellRow]
    next_cursor: str | None
    total: int = Field(ge=0)
    site_count: int = Field(ge=0)
    without_site: int = Field(ge=0)
    allowed_actions: list[Action]
    withheld_actions: list[WithheldAction]


class CellCorrection(Strict):
    site_code: Annotated[str, Field(min_length=1, max_length=32)] | None = None
    latitude: Annotated[float, Field(ge=-90, le=90)] | None = None
    longitude: Annotated[float, Field(ge=-180, le=180)] | None = None
    band: Annotated[str, Field(min_length=1, max_length=16)] | None = None
    pci: Annotated[int, Field(ge=0, le=1007)] | None = None
    eci: Annotated[int, Field(ge=0, le=268435455)] | None = None
    nci: Annotated[int, Field(ge=0, le=68719476735)] | None = None
    arfcn: Annotated[int, Field(ge=0, le=3279165)] | None = None
    azimuth_deg: Annotated[int, Field(ge=0, le=359)] | None = None
    sector: Annotated[int, Field(ge=0, le=99)] | None = None
    region_id: UUID | None = None
    cluster_id: UUID | None = None

    @model_validator(mode="after")
    def some_field(self) -> Self:
        if not self.model_fields_set:
            raise ValueError("Send at least one field to change.")
        for name in ("site_code", "latitude", "longitude"):
            if name in self.model_fields_set and getattr(self, name) is None:
                raise ValueError(f"{name} cannot be cleared here.")
        return self


# J9's shapes as the contract defines them: a cell row, a page of rows and the changed fields of a correction.
