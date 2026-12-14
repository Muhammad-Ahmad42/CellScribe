from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator

FactKind = Literal["kpi_value", "baseline", "aggregate", "count"]
Purpose = Literal["note", "summary", "classify", "extract", "plan", "draft", "answer"]
Outcome = Literal["ok", "refused", "failed", "budget_wait"]
MismatchReason = Literal["no_fact", "precision", "unit"]


class Fact(BaseModel):
    model_config = ConfigDict(frozen=True)

    key: str = Field(min_length=1, max_length=128)
    kind: FactKind
    value: Decimal
    unit: str = ""
    precision: int = Field(ge=0, le=12)
    scope: str = ""
    period: str = ""
    coverage: Decimal | None = None
    loads: tuple[str, ...] = ()


class Packet(BaseModel):
    model_config = ConfigDict(frozen=True)

    facts: tuple[Fact, ...]
    identifiers: tuple[str, ...] = ()
    dates: tuple[str, ...] = ()
    data_used: tuple[str, ...] = ()
    not_checked: tuple[str, ...] = ()
    hash: str | None = None

    def fact(self, key: str) -> Fact | None:
        return next((f for f in self.facts if f.key == key), None)


class Segment(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)

    kind: Literal["text", "figure"]
    text: str | None = None
    fact_key: str | None = None

    @model_validator(mode="after")
    def _shape(self) -> "Segment":
        if self.kind == "text" and (self.text is None or self.fact_key is not None):
            raise ValueError("a text segment carries text only")
        if self.kind == "figure" and (self.fact_key is None or self.text is not None):
            raise ValueError("a figure segment carries a fact key only")
        return self


class Mismatch(BaseModel):
    figure: str
    reason: MismatchReason
    fact_key: str | None = None
    source_value: Decimal | None = None


class CheckResult(BaseModel):
    matched: int
    total: int
    held: tuple[str, ...] = ()
    mismatches: tuple[Mismatch, ...] = ()
    clean_text: str = ""

    @property
    def ok(self) -> bool:
        return not self.mismatches


class CallRequest(BaseModel):
    purpose: Purpose
    holdable: bool = False
    packet: Packet
    prompt_version: str


class CallResult(BaseModel):
    output: str | None
    outcome: Outcome
    cost: Decimal = Decimal(0)
    cache_hit: bool = False


# Shared types of the ai module: facts, packets, segments, check results and model calls.
