from datetime import date, datetime
from typing import Literal
from uuid import UUID

from cellscribe.seed.load_records import Record


class RunCells(Record):
    kind: Literal["all", "group", "list"]
    group_id: UUID | None
    group_name: str | None


class RunScope(Record):
    cells: RunCells
    cell_ids: list[int] | None
    excluded_cell_ids: list[int]
    kpi_slots: list[int] | None
    trigger: Literal["manual", "email", "schedule"]


class Run(Record):
    id: UUID
    workspace: UUID
    kind: Literal["daily", "ad_hoc", "verification"]
    scope_kind: Literal["day", "scoped"]
    day: date
    scope: RunScope
    state: Literal["running", "done", "failed", "cancelled", "superseded"]
    failed_step: str | None
    health_score: int | None
    superseded_by: UUID | None
    started_at: datetime
    finished_at: datetime | None
    cell_count: int
    job_id: int | None


class RunStep(Record):
    workspace: UUID
    run: UUID
    key: str
    state: Literal["waiting", "running", "done", "failed", "not_run"]
    started_at: datetime | None
    finished_at: datetime | None
    figure: dict[str, object] | None
    warnings: list[object]
    failure: dict[str, object] | None
    done_by_load: bool


class RunLoad(Record):
    workspace: UUID
    run: UUID
    load: UUID


# The 5.3 records of the seed file as strict models: runs, their steps and the loads they read.
