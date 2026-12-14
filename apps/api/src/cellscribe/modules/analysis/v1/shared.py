from typing import Literal
from uuid import UUID

from pydantic import Field

from cellscribe.modules.analysis.results.issue_schemas import (
    IssueCell,
    KpiRef,
    MissingReason,
    PartialMark,
    RunRef,
    StaleMark,
)
from cellscribe.modules.analysis.results.schemas import (
    CODE,
    Band,
    ImpactUnit,
    LikelyCause,
    Severity,
    Spark,
    Strict,
    WithheldAction,
)
from cellscribe.modules.intake.service import PersonRef

CauseState = Literal["named", "not_enough_data", "none"]
GroupKind = Literal["region", "cluster", "vendor", "custom"]

__all__ = [
    "CODE",
    "Band",
    "CauseBrief",
    "CauseState",
    "Coverage",
    "GroupBrief",
    "ImpactUnit",
    "IssueCell",
    "KpiRef",
    "LikelyCause",
    "MissingReason",
    "PartialMark",
    "PersonRef",
    "RunRef",
    "Severity",
    "Spark",
    "StaleMark",
    "Strict",
    "WithheldAction",
]


class CauseBrief(Strict):
    code: str = Field(pattern=CODE)
    family: str = Field(min_length=1)
    name: str = Field(min_length=1)
    confidence_pct: int = Field(ge=0, le=100)
    confidence_word: str = Field(min_length=1)


class GroupBrief(Strict):
    id: UUID
    name: str = Field(min_length=1)
    kind: GroupKind


class Coverage(Strict):
    hours: int = Field(ge=0)
    of: int = Field(ge=1)


# The small models the engineer views share: a cause line, a group, coverage and the re-exported kit.
