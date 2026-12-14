from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import Field

from cellscribe.modules.delivery.shared import Option, PersonRef, Strict, WithheldAction

Cadence = Literal["daily", "weekly", "monthly"]
Format = Literal["xlsx", "pdf"]
Theme = Literal["light", "dark"]
TIME = r"^(?:[01][0-9]|2[0-3]):[0-5][0-9]$"


class ScheduleCreate(Strict):
    name: str = Field(min_length=2, max_length=80)
    cadence: Cadence
    weekday: int | None = Field(ge=1, le=7)
    month_day: int | None = Field(ge=1, le=28)
    at_local: str = Field(pattern=TIME)
    group_ids: list[UUID] | None = Field(min_length=1, max_length=100)
    kpi_slots: list[int] | None = Field(min_length=1)
    recipient_list_id: UUID
    formats: list[Format] = Field(min_length=1)
    pdf_theme: Theme
    wait_source_ids: list[UUID] = Field(max_length=20)
    wait_minutes: int = Field(ge=0, le=360)


class ScheduleUpdate(Strict):
    name: str | None = Field(default=None, min_length=2, max_length=80)
    cadence: Cadence | None = None
    weekday: int | None = Field(default=None, ge=1, le=7)
    month_day: int | None = Field(default=None, ge=1, le=28)
    at_local: str | None = Field(default=None, pattern=TIME)
    group_ids: list[UUID] | None = Field(default=None, min_length=1, max_length=100)
    kpi_slots: list[int] | None = Field(default=None, min_length=1)
    recipient_list_id: UUID | None = None
    formats: list[Format] | None = Field(default=None, min_length=1)
    pdf_theme: Theme | None = None
    wait_source_ids: list[UUID] | None = Field(default=None, max_length=20)
    wait_minutes: int | None = Field(default=None, ge=0, le=360)


class GroupRef(Strict):
    id: UUID
    name: str = Field(min_length=1)


class KpiRef(Strict):
    slot: int = Field(ge=1)
    name: str = Field(min_length=1)


class Scope(Strict):
    groups: Literal["all"] | list[GroupRef]
    kpis: Literal["all"] | list[KpiRef]


class LastReport(Strict):
    id: UUID
    sent_at: datetime


class Schedule(Strict):
    id: UUID
    name: str = Field(min_length=1, max_length=80)
    cadence: Cadence
    at_local: str = Field(pattern=TIME)
    weekday: int | None
    month_day: int | None
    scope: Scope
    recipient_list: Option
    formats: list[Format]
    pdf_theme: Theme
    wait_sources: list[Option]
    wait_minutes: int
    next_due_at: datetime | None
    paused_at: datetime | None
    paused_by: PersonRef | None
    last_report: LastReport | None
    version: int = Field(ge=1)
    allowed_actions: list[Literal["edit", "pause", "resume"]]
    withheld_actions: list[WithheldAction]


class SchedulePage(Strict):
    data: list[Schedule]
    next_cursor: str | None = Field(min_length=1)
    total: int = Field(ge=0)
    withheld_actions: list[WithheldAction]


# The contract's schedule models: create and update bodies, the schedule and its page.
