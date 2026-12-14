from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import ConfigDict, Field, SerializerFunctionWrapHandler, model_serializer

from cellscribe.modules.intake.service import PersonRef
from cellscribe.modules.normalisation.settings_schemas import JobRef, Strict

ImportState = Literal["checking", "imported", "failed"]
TopologyCode = Literal[
    "missing_site",
    "missing_coordinates",
    "bad_coordinates",
    "repeated_cell",
    "bad_azimuth",
    "missing_cell_name",
    "unknown_band",
]


class TopologyImport(Strict):
    id: UUID
    file_name: str = Field(min_length=1)
    size_bytes: int = Field(ge=0)
    state: ImportState
    started_at: datetime
    finished_at: datetime | None
    imported_by: PersonRef
    sites: int | None = Field(ge=0)
    cells: int | None = Field(ge=0)
    groups: int | None = Field(ge=0)
    rows_rejected: int | None = Field(ge=0)
    reason: str | None = Field(min_length=1)
    sites_added: int | None = Field(default=None, ge=0)
    cells_updated: int | None = Field(default=None, ge=0)


class TopologyTotals(Strict):
    sites: int = Field(ge=0)
    cells: int = Field(ge=0)
    groups: int = Field(ge=0)


class TopologyImportPage(Strict):
    data: list[TopologyImport]
    next_cursor: str | None = Field(min_length=1)
    totals: TopologyTotals


class TopologyImportAccepted(Strict):
    model_config = ConfigDict(frozen=True, extra="forbid", populate_by_name=True)

    import_: TopologyImport = Field(alias="import")
    job: JobRef

    @model_serializer(mode="wrap")
    def _named(self, handler: SerializerFunctionWrapHandler) -> dict[str, object]:
        body = dict(handler(self))
        if "import_" in body:
            body["import"] = body.pop("import_")
        return body


class TopologyReason(Strict):
    code: TopologyCode
    text: str = Field(min_length=1)


class TopologyRejectedRow(Strict):
    row: int = Field(ge=1)
    column: str = Field(min_length=1)
    reason: TopologyReason


class TopologyRejectPage(Strict):
    import_id: UUID
    file_name: str = Field(min_length=1)
    total: int = Field(ge=0)
    data: list[TopologyRejectedRow]
    next_cursor: str | None = Field(min_length=1)


# The contract's site list models: an import, the page with the totals, the 202 and the rejected rows.
