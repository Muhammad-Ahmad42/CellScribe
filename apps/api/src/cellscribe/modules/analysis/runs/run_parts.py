import importlib
from datetime import UTC, datetime
from typing import Literal
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.modules.analysis.models import RunRow
from cellscribe.modules.analysis.runs import gather as read
from cellscribe.modules.analysis.runs import repository
from cellscribe.modules.analysis.runs.cells_schemas import RunCellsAll, RunCellsGroup, RunCellsList
from cellscribe.modules.analysis.runs.gather import Gathered
from cellscribe.modules.analysis.runs.run_schemas import (
    Episodes,
    FigureCounts,
    FiguresPart,
    NoteCounts,
    NotesPart,
    RunScopeFull,
    RunSummary,
)
from cellscribe.modules.analysis.runs.schemas import RunFile
from cellscribe.modules.intake.service import load_origin, loads_for_days
from cellscribe.modules.normalisation.service import cell_names

SUMMARY_STATES = frozenset({"done", "superseded"})


async def files_of(session: AsyncSession, row: RunRow, load_ids: list[UUID]) -> list[RunFile]:
    spans = {each.load_id: each for each in await loads_for_days(session, row.day, row.day)}
    shown: list[RunFile] = []
    for load_id in load_ids:
        origin = await load_origin(session, load_id)
        if origin is not None:
            health = spans[load_id].health_score if load_id in spans else None
            shown.append(RunFile(load_id=load_id, file_name=origin.file_name, health_score=health))
    return shown


async def scope_full(session: AsyncSession, row: RunRow) -> RunScopeFull:
    scope = row.scope
    cells: RunCellsAll | RunCellsGroup | RunCellsList = RunCellsAll(kind="all")
    if scope.cells_kind == "group" and scope.group_id is not None:
        cells = RunCellsGroup(kind="group", group_id=scope.group_id)
    elif scope.cells_kind == "list" and scope.cell_ids:
        named = await cell_names(session, scope.cell_ids)
        names = [named[each].name for each in scope.cell_ids if each in named]
        cells = RunCellsList(kind="list", names=names) if names else cells
    return RunScopeFull(
        cells=cells,
        group_name=scope.group_name,
        excluded_cell_ids=list(scope.excluded_cell_ids),
        cell_count=row.cell_count,
        kpi_slots=None if scope.kpi_slots is None else list(scope.kpi_slots),
        kpi_count=None if scope.kpi_slots is None else len(scope.kpi_slots),
    )


async def summary_of(
    session: AsyncSession, context: WorkspaceContext, row: RunRow, found: Gathered, trace_id: str
) -> RunSummary | None:
    if row.state not in SUMMARY_STATES:
        return None
    groups, cells = await repository.episode_counts(session, row.id)
    now = datetime.now(UTC)
    ai = importlib.import_module("cellscribe.modules.ai.service")
    counts = (await ai.run_note_counts(session, [row.id])).get(row.id)
    status: Literal["ok", "unavailable"] = "ok" if counts is not None else "unavailable"
    trace = None if counts is not None else trace_id
    notes = figures = None
    if counts is not None:
        wf = importlib.import_module("cellscribe.modules.workflow.service")
        notes = NoteCounts(
            waiting=counts.waiting,
            for_you=await wf.waiting_for_you(session, context),
            for_others=await wf.waiting_for_others(session, context),
            approved=counts.approved,
        )
        figures = FigureCounts(matched=counts.matched, total=counts.total, held=counts.held)
    return RunSummary(
        issues=read.counts_of(row, found),
        episodes=Episodes(count=groups, cells=cells),
        notes=NotesPart(status=status, checked_at=now, trace_id=trace, value=notes),
        figures=FiguresPart(status=status, checked_at=now, trace_id=trace, value=figures),
    )


# The parts of a full run read: its files, its scope as asked for, and E6's summary with its parts.
