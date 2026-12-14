from datetime import UTC, datetime
from uuid import UUID

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.problems import NOT_FOUND, ProblemError
from cellscribe.modules.normalisation import day_marks, day_repository, read_repository
from cellscribe.modules.normalisation.cursors import decode_cell, decode_row, encode_cell
from cellscribe.modules.normalisation.day_repository import CellQuery
from cellscribe.modules.normalisation.day_schemas import LoadCellPage
from cellscribe.modules.normalisation.load_files import day_score, figures, missing_reason, no_figures
from cellscribe.modules.normalisation.load_runs import load_run, runs_for_loads
from cellscribe.modules.normalisation.load_schemas import Load, LoadCells, Period, RejectPage
from cellscribe.modules.normalisation.read_parts import gather, period_of, reject_page, stamps_for, withheld


async def get_load(context: WorkspaceContext, load_id: UUID) -> Load:
    now = datetime.now(UTC)
    async with context.transaction() as session:
        row = await read_repository.load_row(session, load_id)
        if row is None:
            raise ProblemError(NOT_FOUND)
        facts = await gather(session, row, now)
        runs = await runs_for_loads(session, [row.id])
    health = day_score(facts.scores)
    reason = missing_reason(row.state, health)
    late = sum(1 for each in facts.missing if each.state == "late")
    wanted = [("start", Capability.ANALYSES_RUN), ("replace", Capability.FILES_UPLOAD)]
    allowed, held = withheld(context, wanted)
    shown = no_figures() if reason else figures(facts.counts, facts.scores, late, len(facts.duplicates))
    return Load.model_validate(
        {
            "id": row.id,
            "state": row.state,
            "superseded_by": row.superseded_by if row.state == "superseded" else None,
            "period": Period(first_day=facts.first, last_day=facts.last),
            "health_score": health,
            "health_missing": reason,
            "health_threshold": facts.threshold,
            "cells": LoadCells(expected=facts.expected, reported=facts.counts.cells),
            "figures": shown,
            "partial": day_marks.partial_mark(facts.items, row.id),
            "files": [*facts.files, *facts.duplicates, *facts.missing],
            "rejects": facts.rejects,
            "run": load_run(runs.get(row.id)),
            "allowed_actions": allowed,
            "withheld_actions": held,
            "checked_at": now,
        }
    )


async def list_cells(
    context: WorkspaceContext, load_id: UUID, cursor: str | None, limit: int, q: str | None
) -> LoadCellPage:
    after = decode_cell(cursor)
    async with context.transaction() as session:
        row = await read_repository.load_row(session, load_id)
        if row is None:
            raise ProblemError(NOT_FOUND)
        first, last = await period_of(session, row)
        stamps = await stamps_for(session, first, last)
        query = CellQuery(first, last, list(stamps.values()), q)
        found = await day_repository.cell_findings(session, query, after, limit + 1)
    shown = found[:limit]
    tail = shown[-1] if len(found) > limit else None
    more = None if tail is None else encode_cell(tail.missing_days, tail.outage_days, tail.name)
    return LoadCellPage.model_validate({"data": [vars(each) for each in shown], "next_cursor": more})


async def list_rejects(
    context: WorkspaceContext, load_id: UUID, cursor: str | None, limit: int
) -> RejectPage:
    after = decode_row(cursor)
    async with context.transaction() as session:
        row = await read_repository.load_row(session, load_id)
        if row is None:
            raise ProblemError(NOT_FOUND)
        return await reject_page(session, load_id, row.file_name, after, limit)


# The load reads: getLoad with files, figures and rejects, the cells with findings and rejected rows.
