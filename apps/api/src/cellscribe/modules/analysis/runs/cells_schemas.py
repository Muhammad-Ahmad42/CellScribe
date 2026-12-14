from datetime import date
from typing import Annotated, Literal
from uuid import UUID

from pydantic import Field, StrictInt

from cellscribe.modules.analysis.runs.schemas import Strict

MAX_NAMES = 5000


class RunCellsAll(Strict):
    kind: Literal["all"]


class RunCellsGroup(Strict):
    kind: Literal["group"]
    group_id: UUID


class RunCellsList(Strict):
    kind: Literal["list"]
    names: list[Annotated[str, Field(min_length=1, max_length=100)]] = Field(
        min_length=1, max_length=MAX_NAMES
    )


RunCells = Annotated[RunCellsAll | RunCellsGroup | RunCellsList, Field(discriminator="kind")]


class RunRequest(Strict):
    first_day: date
    last_day: date
    cells: RunCells
    excluded_cell_ids: list[StrictInt]
    kpi_slots: list[Annotated[int, Field(ge=1)]] | None = Field(min_length=1)


# The body of startRuns: the days, the cells (all, a group or names), cells left out and the KPIs chosen.
