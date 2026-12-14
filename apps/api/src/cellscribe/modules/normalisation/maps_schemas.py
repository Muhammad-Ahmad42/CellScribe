from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import Field

from cellscribe.modules.intake.service import PersonRef
from cellscribe.modules.normalisation.settings_schemas import Strict, WithheldAction

TargetName = Literal["cell", "date", "kpi_value", "kpi_numerator", "kpi_denominator", "ignored"]
ColumnState = Literal["mapped", "not_mapped", "ignored", "not_in_file"]
LastFileState = Literal["checking", "loaded", "partial", "failed"]
MapAction = Literal["save", "test", "load_again"]


class ColumnTarget(Strict):
    kind: TargetName
    slot: int | None = Field(ge=1)


class AssignmentIn(Strict):
    header: str = Field(min_length=1, max_length=200)
    target: ColumnTarget


class ColumnMapUpdate(Strict):
    columns: list[AssignmentIn] = Field(min_length=1, max_length=500)


class MappedColumn(Strict):
    header: str = Field(min_length=1)
    example: str | None
    target: ColumnTarget | None
    state: ColumnState
    mapped_in_version: int | None = Field(ge=1)


class VendorPack(Strict):
    code: str = Field(pattern=r"^[a-z0-9]+(?:_[a-z0-9]+)*$")
    label: str = Field(min_length=1)


class MapLastFile(Strict):
    file_id: UUID
    name: str = Field(min_length=1)
    received_at: datetime
    state: LastFileState


class ColumnMap(Strict):
    source_id: UUID
    version: int = Field(ge=1)
    saved_at: datetime | None
    saved_by: PersonRef | None
    vendor_pack: VendorPack | None
    last_file: MapLastFile | None
    columns: list[MappedColumn]
    allowed_actions: list[MapAction]
    withheld_actions: list[WithheldAction]


# The contract's column map models: a target, the whole-map update and the map set against the last file.
