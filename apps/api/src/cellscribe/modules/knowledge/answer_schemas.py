from datetime import date, datetime
from typing import Annotated, Literal
from uuid import UUID

from pydantic import Field, StringConstraints

from cellscribe.modules.knowledge.schemas import JobRef, Strict, WithheldAction

FACT_ID = r"^[a-z_]+\.[A-Za-z0-9_-]+$"
Status = Literal["running", "answered", "not_enough_data", "facts_only", "failed"]
Tool = Literal[
    "data_health",
    "rank_worst_cells",
    "explain_cell",
    "kpi_trend",
    "neighbour_check",
    "what_changed",
    "cells_near",
    "outage_status",
    "compliance_pack",
    "search_knowledge",
]


class CellRef(Strict):
    id: int = Field(ge=1)
    name: str = Field(min_length=1)


class KpiRef(Strict):
    code: str
    name: str = Field(min_length=1)
    unit: str = Field(min_length=1)
    better: Literal["higher", "lower"]


class Understood(Strict):
    cells: list[CellRef]
    kpis: list[KpiRef]
    days: list[date]


class Step(Strict):
    kind: Literal["understood", "tool", "writing", "checking"]
    tool: Tool | None
    detail: str | None = Field(min_length=1)
    rows: int | None = Field(ge=0)
    state: Literal["done", "current", "to_do"]


class TextRun(Strict):
    text: str = Field(min_length=1)


class FactRun(Strict):
    fact_id: str = Field(pattern=FACT_ID, max_length=64)


class FactSource(Strict):
    file: str | None = Field(min_length=1)
    row: int | None = Field(ge=1)
    rows: int | None = Field(ge=1)
    load_id: UUID | None


class FactPeriod(Strict):
    grain: Literal["day"]
    from_: datetime = Field(serialization_alias="from")
    to: datetime


class AnswerFact(Strict):
    id: str = Field(pattern=FACT_ID, max_length=64)
    kind: Literal["kpi_value", "baseline", "aggregate", "count"]
    label: str = Field(min_length=1)
    value: float | None
    unit: str | None = Field(min_length=1)
    at: datetime | None
    missing_reason: None = None
    cell: CellRef | None
    period: FactPeriod
    sources: list[FactSource]


class Mismatch(Strict):
    figure: str = Field(min_length=1)
    source_value: str | None = Field(min_length=1)


class NumberCheck(Strict):
    matched: int = Field(ge=0)
    total: int = Field(ge=0)
    mismatches: list[Mismatch]


class Confidence(Strict):
    pct: int = Field(ge=0, le=100)
    word: str = Field(min_length=1)
    basis: str | None = Field(min_length=1)


class Reason(Strict):
    reason: str = Field(min_length=1)


class FactsOnly(Strict):
    reason: Literal["number_check", "model_unavailable"]


class CitedNote(Strict):
    id: UUID
    version: int = Field(ge=1)
    allowed_actions: list[Literal["edit"]]
    withheld_actions: list[WithheldAction]


class IssueCitation(Strict):
    kind: Literal["issue"]
    id: UUID
    cell_name: str = Field(min_length=1)
    kpi_name: str = Field(min_length=1)
    day: date
    note: CitedNote | None


class CellCitation(Strict):
    kind: Literal["cell"]
    id: int = Field(ge=1)
    name: str = Field(min_length=1)


class DocumentCitation(Strict):
    kind: Literal["document"]
    id: UUID
    title: str = Field(min_length=1)


class Answer(Strict):
    id: UUID
    text: str = Field(min_length=1, max_length=500)
    issue_id: UUID | None
    status: Status
    asked_at: datetime
    understood: Understood | None
    steps: list[Step]
    segments: list[TextRun | FactRun]
    facts: list[AnswerFact]
    number_check: NumberCheck | None
    data_used: list[str]
    not_checked: list[str]
    confidence: Confidence | None
    not_enough_data: Reason | None
    facts_only: FactsOnly | None
    citations: list[IssueCitation | CellCitation | DocumentCitation]
    stale: None = None
    partial: None = None
    trace_id: str | None = Field(min_length=1)


class QuestionCreate(Strict):
    text: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=500)]
    issue_id: UUID | None


class QuestionAccepted(Strict):
    answer: Answer
    job: JobRef


# The response and request models of D11's two operations, matching the contract's answer schemas.
