from typing import Annotated, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, StringConstraints


class Strict(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")


class JobRef(Strict):
    id: str = Field(pattern=r"^[0-9]+$", max_length=20)


class AgentRunRerunAccepted(Strict):
    run_id: UUID
    attempt: int = Field(ge=2)
    job: JobRef


class ReleaseRule(Strict):
    email_type: str
    rule: Literal["send", "approve", "hand_over", "quarantine"]
    reviewer_first: bool
    rule_label: str = Field(min_length=1)
    editable: bool


InsideDomain = Annotated[
    str,
    StringConstraints(
        max_length=253,
        pattern=r"^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$",
    ),
]


class RecipientListOption(Strict):
    id: UUID
    name: str = Field(min_length=1)


class WithheldAction(Strict):
    action: str
    code: Literal["missing_capability"]
    reason: str = Field(min_length=1)
    required_roles: list[str]


class AgentSettings(Strict):
    autonomy: Literal["observe", "advise", "act_with_approval"]
    confidence_floor_pct: int = Field(ge=50, le=95, multiple_of=5)
    release_rules: list[ReleaseRule]
    kpi_report_list: RecipientListOption | None
    list_options: list[RecipientListOption]
    inside_domains: list[InsideDomain]
    version: int = Field(ge=1)
    allowed_actions: list[Literal["edit"]]
    withheld_actions: list[WithheldAction]


class ReleaseRuleChange(Strict):
    email_type: Literal[
        "kpi_report",
        "analysis_request",
        "complaint",
        "alarm_notice",
        "change_completed",
        "management_request",
        "unknown",
    ]
    reviewer_first: bool


class AgentSettingsUpdate(Strict):
    autonomy: Literal["observe", "advise", "act_with_approval"] | None = None
    confidence_floor_pct: int | None = Field(default=None, ge=50, le=95, multiple_of=5)
    kpi_report_list_id: UUID | None = None
    inside_domains: Annotated[list[InsideDomain], Field(max_length=20)] | None = None
    release_rules: Annotated[list[ReleaseRuleChange], Field(max_length=7)] | None = None


# The agent routes' bodies, as the contract names them: the rerun's 202 and the agent settings.
