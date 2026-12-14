import re
from datetime import date
from typing import Literal
from uuid import UUID

from pydantic import Field

from cellscribe.core.problems import VALIDATION, FieldError, ProblemError
from cellscribe.modules.analysis.v1.shared import CODE, Strict
from cellscribe.modules.analysis.v1.worklist_filters import WorklistQuery

SEVERITIES = ("critical", "major", "minor")
Sort = Literal[
    "-impact",
    "impact",
    "-deviation",
    "deviation",
    "cell",
    "-cell",
    "kpi",
    "-kpi",
    "cause",
    "-cause",
    "-severity",
    "severity",
    "state",
    "-state",
]
CODE_PATTERN = re.compile(CODE)


class WorklistParams(Strict):
    day: date | None = Field(default=None, description="The day, YYYY-MM-DD in the workspace's zone.")
    sort: Sort = Field(default="-impact", description="One sorted column, - for descending.")
    q: str | None = Field(default=None, min_length=1, max_length=64, description="Part of a cell's name.")
    signature: UUID | None = Field(default=None, description="One fault signature.")
    group: UUID | None = Field(default=None, description="One cell group.")
    band: str | None = Field(default=None, description="Bands, comma-separated.")
    severity: str | None = Field(default=None, description="Severities, comma-separated.")
    kpi: str | None = Field(default=None, pattern=CODE, description="One KPI's code.")
    cause: str | None = Field(default=None, description="Cause codes, comma-separated.")
    limit: int = Field(default=50, ge=1, le=200, description="How many items a page holds.")
    cursor: str | None = Field(default=None, min_length=1, description="The cursor of the page.")


def _split(
    raw: str | None, pointer: str, ok: tuple[re.Pattern[str] | None, tuple[str, ...]], most: int
) -> list[str]:
    pattern, words = ok
    found = list(dict.fromkeys(each for each in (raw or "").split(",") if each))
    wrong = [
        each
        for each in found
        if len(each) > 64
        or (pattern is not None and not pattern.match(each))
        or (words and each not in words)
    ]
    if wrong or len(found) > most:
        raise ProblemError(VALIDATION, errors=[FieldError(pointer=pointer, detail="Use a valid, short list")])
    return found


def to_query(params: WorklistParams) -> WorklistQuery:
    return WorklistQuery(
        day=params.day,
        sort=params.sort,
        q=params.q,
        signature=params.signature,
        group=params.group,
        bands=_split(params.band, "/band", (re.compile(r"^.{1,16}$"), ()), 20),
        severities=_split(params.severity, "/severity", (None, SEVERITIES), 3),
        kpi=params.kpi,
        causes=_split(params.cause, "/cause", (CODE_PATTERN, ()), 50),
        limit=params.limit,
        cursor=params.cursor,
    )


# The worklist's query parameters as one model, with the comma-separated lists checked and split.
