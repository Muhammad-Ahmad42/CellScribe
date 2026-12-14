from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from cellscribe.modules.admin.settings.withheld import WithheldAction

StepKey = Literal["connect_data", "first_file", "data_health", "schedule", "action_library", "invite_team"]
StepState = Literal["to_do", "waiting", "done", "skipped", "unknown"]
PartName = Literal[
    "connect_data",
    "first_file",
    "data_health",
    "schedule",
    "action_library",
    "invite_team",
    "mailbox",
    "schedules",
]


class Strict(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")


class Target(Strict):
    nav_id: str = Field(min_length=1)
    params: dict[str, str]


class SetupStep(Strict):
    key: StepKey
    required: bool
    state: StepState
    done_at: datetime | None
    skipped_by: str | None
    skipped_at: datetime | None
    target: Target | None
    allowed_actions: list[Literal["skip", "unskip"]]
    withheld_actions: list[WithheldAction]


class Progress(Strict):
    done: int = Field(ge=0)
    total: int = Field(ge=6)


class SetupMailbox(Strict):
    address: str
    state: Literal["connected", "disconnected"]
    last_received_at: datetime | None
    disconnected_at: datetime | None


class SetupSchedule(Strict):
    name: str = Field(min_length=1)
    cadence: Literal["daily", "weekly", "monthly"]
    at_local: str
    weekday: int | None
    month_day: int | None
    recipient_list_name: str = Field(min_length=1)
    formats: list[Literal["xlsx", "pdf"]]


class Running(Strict):
    mailbox: SetupMailbox | None
    schedules: list[SetupSchedule] | None
    first_report_at: datetime | None


class Setup(Strict):
    steps: list[SetupStep]
    progress: Progress
    required_done: bool
    running: Running
    partial: list[PartName]
    withheld_actions: list[WithheldAction]
    version: int = Field(ge=1)


class SetupStepUpdate(Strict):
    skipped: bool


class Facts(Strict):
    connected: bool | None = None
    first_file_at: datetime | None = None
    has_file: bool | None = None
    health_load: UUID | None = None
    has_health: bool | None = None
    has_actions: bool | None = None
    mailbox: SetupMailbox | None = None
    mailbox_read: bool = False


# The setup read models, as the contract shapes them, and the facts the steps are worked out from.
