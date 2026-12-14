from datetime import date
from typing import Annotated
from uuid import UUID

from fastapi import Query
from pydantic import BaseModel, ConfigDict, Field, field_validator

from cellscribe.core.problems import VALIDATION, FieldError, ProblemError
from cellscribe.modules.network.filters import Filters

Limit = Annotated[int, Query(ge=1, le=200, description="How many items a page holds.")]
Cursor = Annotated[str | None, Query(min_length=1, description="The next_cursor of the page before.")]
SEVERITIES = ("critical", "major", "minor")
PERIODS = (7, 14, 28)
KPI_CODE = r"^[a-z0-9]+(?:_[a-z0-9]+)*$"


def _split(value: str | None, pointer: str) -> list[str]:
    found = [each.strip() for each in (value or "").split(",") if each.strip()]
    if len(found) > 50 or any(len(each) > 64 for each in found):
        raise ProblemError(VALIDATION, errors=[FieldError(pointer=pointer, detail="is too long")])
    return found


def filters(
    group: Annotated[UUID | None, Query(description="One cell group.")] = None,
    band: Annotated[str | None, Query(max_length=400, description="Bands, comma-separated.")] = None,
    severity: Annotated[str | None, Query(max_length=60, description="Severities, comma-separated.")] = None,
    kpi: Annotated[str | None, Query(pattern=KPI_CODE, max_length=64, description="One KPI's code.")] = None,
    cause: Annotated[str | None, Query(max_length=2000, description="Causes, comma-separated.")] = None,
) -> Filters:
    chosen = _split(severity, "/severity")
    if any(each not in SEVERITIES for each in chosen):
        raise ProblemError(VALIDATION, errors=[FieldError(pointer="/severity", detail="is not a severity")])
    return Filters(group, _split(band, "/band"), chosen, kpi, _split(cause, "/cause"))


class HeatmapParams(BaseModel):
    model_config = ConfigDict(extra="ignore")

    to: date | None = Field(default=None, description="The last day; the latest analysed day if left out.")
    days: int = Field(default=14, description="How many days up to `to`: 7, 14 or 28.")
    limit: int = Field(default=50, ge=1, le=200, description="How many items a page holds.")
    cursor: str | None = Field(default=None, min_length=1, description="The next_cursor of the page before.")

    @field_validator("days")
    @classmethod
    def offered(cls, value: int) -> int:
        if value not in PERIODS:
            raise ValueError("is not one of the allowed values")
        return value


# The query parameters the network reads share: paging, and the comma-separated filters parsed once.
