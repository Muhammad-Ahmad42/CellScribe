from dataclasses import dataclass
from datetime import date
from typing import Literal, cast
from uuid import UUID

from pydantic import BaseModel, ConfigDict

RunKind = Literal["daily", "ad_hoc", "verification"]
ScopeKind = Literal["day", "scoped"]
RunState = Literal["queued", "running", "stopping", "done", "failed", "cancelled", "superseded"]
StepKey = Literal[
    "read_files",
    "check_data_health",
    "compare_baselines",
    "match_signatures",
    "rank_impact",
    "find_causes",
    "write_notes",
    "check_numbers",
]
StepState = Literal["waiting", "running", "done", "failed", "not_run"]
Severity = Literal["critical", "major", "minor"]
Trigger = Literal["manual", "email", "schedule"]
CellsKind = Literal["all", "group", "list"]
FailureCode = Literal["file_unreadable", "attempts_exhausted", "unexpected"]

STEP_KEYS: tuple[StepKey, ...] = (
    "read_files",
    "check_data_health",
    "compare_baselines",
    "match_signatures",
    "rank_impact",
    "find_causes",
    "write_notes",
    "check_numbers",
)
ANALYSE_STEPS: tuple[StepKey, ...] = ("compare_baselines", "match_signatures", "rank_impact", "find_causes")
LATER_STEPS: tuple[StepKey, ...] = ("write_notes", "check_numbers")
LIVE_STATES = frozenset({"queued", "running", "stopping"})
ENDED_STATES = frozenset({"done", "failed", "cancelled", "superseded"})


class RunRef(BaseModel):
    model_config = ConfigDict(frozen=True)

    id: UUID
    kind: RunKind
    day: date
    state: RunState
    superseded_by: UUID | None


@dataclass(frozen=True)
class RunScope:
    cells_kind: CellsKind = "all"
    group_id: UUID | None = None
    group_name: str | None = None
    cell_ids: tuple[int, ...] | None = None
    excluded_cell_ids: tuple[int, ...] = ()
    kpi_slots: tuple[int, ...] | None = None
    trigger: Trigger = "schedule"

    @property
    def whole_day(self) -> bool:
        return self.cells_kind == "all" and self.kpi_slots is None and not self.excluded_cell_ids

    def to_json(self) -> dict[str, object]:
        return {
            "cells": {
                "kind": self.cells_kind,
                "group_id": None if self.group_id is None else str(self.group_id),
                "group_name": self.group_name,
            },
            "cell_ids": None if self.cell_ids is None else list(self.cell_ids),
            "excluded_cell_ids": list(self.excluded_cell_ids),
            "kpi_slots": None if self.kpi_slots is None else list(self.kpi_slots),
            "trigger": self.trigger,
        }

    @classmethod
    def from_json(cls, raw: object) -> "RunScope":
        data = cast(dict[str, object], raw if isinstance(raw, dict) else {})
        cells = cast(dict[str, object], data.get("cells") or {})
        group = cells.get("group_id")
        ids, slots = data.get("cell_ids"), data.get("kpi_slots")
        return cls(
            cells_kind=cast(CellsKind, cells.get("kind") or "all"),
            group_id=None if group is None else UUID(str(group)),
            group_name=None if cells.get("group_name") is None else str(cells["group_name"]),
            cell_ids=None if not isinstance(ids, list) else tuple(int(each) for each in ids),
            excluded_cell_ids=tuple(
                int(each) for each in cast(list[int], data.get("excluded_cell_ids") or [])
            ),
            kpi_slots=None if not isinstance(slots, list) else tuple(int(each) for each in slots),
            trigger=cast(Trigger, data.get("trigger") or "schedule"),
        )


# Types shared by analysis's parts: the run's literals, its reference, and the scope kept with each run.
