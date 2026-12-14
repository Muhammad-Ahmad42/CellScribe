from datetime import date, datetime
from uuid import UUID

from pydantic import Field

from cellscribe.modules.analysis.results.issue_schemas import MissingReason, StaleMark
from cellscribe.modules.analysis.results.schemas import CODE, Severity, Spark, Strict

Family = str


class EpisodeCause(Strict):
    family: str = Field(min_length=1)
    confidence_pct: int = Field(ge=0, le=100)
    confidence_word: str = Field(min_length=1)


class Episode(Strict):
    id: UUID
    name: str = Field(min_length=1)
    severity: Severity
    start: str
    end: str | None
    cell_count: int = Field(ge=1)
    site_count: int = Field(ge=1)
    kpi_short_names: list[str] = Field(min_length=1)
    cause: EpisodeCause | None
    spark: Spark


class EpisodePage(Strict):
    data: list[Episode]
    next_cursor: str | None = Field(min_length=1)
    checked_at: datetime


class SignatureKpi(Strict):
    kpi_name: str = Field(min_length=1)
    condition: str = Field(min_length=1)


class FaultSignature(Strict):
    id: UUID
    code: str = Field(pattern=CODE)
    family: Family
    name: str = Field(min_length=1)
    kpis: list[SignatureKpi] = Field(min_length=1)
    fired_cells_today: int | None = Field(ge=0)
    fired_90d: int | None = Field(ge=0)
    last_fired_day: date | None
    counts_missing: MissingReason | None
    version: int = Field(ge=1)


class FaultSignaturePage(Strict):
    data: list[FaultSignature]
    next_cursor: str | None = Field(min_length=1)
    as_of: datetime
    stale: StaleMark | None


class SignatureIssue(Strict):
    id: UUID
    cell_name: str = Field(min_length=1)
    kpi_name: str = Field(min_length=1)
    severity: Severity
    day: date


class SignatureIssuePage(Strict):
    data: list[SignatureIssue]
    next_cursor: str | None = Field(min_length=1)


class CauseItem(Strict):
    code: str = Field(pattern=CODE)
    name: str = Field(min_length=1)


class CauseFamily(Strict):
    code: str = Field(pattern=CODE)
    name: str = Field(min_length=1)
    causes: list[CauseItem] = Field(min_length=1)


class CauseFamilyPage(Strict):
    data: list[CauseFamily]
    next_cursor: str | None = Field(min_length=1)


# The contract's episode, fault signature, signature issue and cause list models.
