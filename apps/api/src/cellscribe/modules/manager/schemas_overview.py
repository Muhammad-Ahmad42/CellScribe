from datetime import date, datetime
from typing import Literal

from pydantic import Field

from cellscribe.modules.manager.schemas import KpiRef, Meta, MissingReason, PartialMark, StaleMark, Strict


class AvailabilityFigure(Strict):
    kpi: KpiRef
    value: float | None
    missing_reason: MissingReason | None
    target: float | None
    below_target: bool
    trend: list[float | None]


class IssueCountFigures(Strict):
    critical: int = Field(ge=0)
    major: int = Field(ge=0)
    total: int = Field(ge=0)
    trend_critical: list[int | None]
    trend_major: list[int | None]


class ImpactCount(Strict):
    count: int | None = Field(ge=0)
    missing_reason: MissingReason | None
    line: str = Field(min_length=1)
    trend: list[int | None]


class ImpactFigures(Strict):
    users: ImpactCount
    attempts: ImpactCount
    basis: str | None = Field(min_length=1)


class AvailabilityPart(Meta):
    value: AvailabilityFigure | None


class IssuesPart(Meta):
    value: IssueCountFigures | None


class ImpactPart(Meta):
    value: ImpactFigures | None


class ManagerOverview(Strict):
    day: date | None
    workspace_name: str = Field(min_length=1)
    days: list[date] = Field(max_length=14)
    window_days: Literal[14]
    availability: AvailabilityPart
    issues: IssuesPart
    impact: ImpactPart
    partial: PartialMark | None
    stale: StaleMark | None
    checked_at: datetime


# The contract's ManagerOverview: H1's workspace health, each part with its own status.
