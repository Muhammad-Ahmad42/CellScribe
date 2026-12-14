from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

HHMM = r"^(?:[01][0-9]|2[0-3]):[0-5][0-9]$"
PartStatus = Literal["ok", "unavailable"]
MissingCode = Literal["not_scored_yet", "not_counted", "still_checking", "file_unreadable"]


class Strict(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")


class Meta(Strict):
    status: PartStatus
    checked_at: datetime
    trace_id: str | None = Field(min_length=1)


class MissingReason(Strict):
    code: MissingCode
    text: str = Field(min_length=1)


class KpiRef(Strict):
    code: str = Field(pattern=r"^[a-z0-9]+(?:_[a-z0-9]+)*$")
    name: str = Field(min_length=1)
    unit: str = Field(min_length=1)
    better: Literal["higher", "lower"]


class CellRef(Strict):
    id: int = Field(ge=1)
    name: str = Field(min_length=1)


class PersonRef(Strict):
    id: UUID
    name: str = Field(min_length=1)


class PartialMark(Strict):
    files_loaded: int = Field(ge=0)
    files_expected: int = Field(ge=1)
    load_id: UUID


class StaleMark(Strict):
    last_file_at: datetime
    usual_at: str | None = Field(pattern=HHMM)


class WithheldAction(Strict):
    action: str = Field(pattern=r"^[a-z]+(?:_[a-z]+)*$")
    code: Literal["missing_capability"]
    reason: str = Field(min_length=1)
    required_roles: list[str]


# The shapes the three manager reads share: a part's status, a missing reason, references and the two marks.
