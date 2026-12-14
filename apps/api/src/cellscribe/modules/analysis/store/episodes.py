from collections.abc import Mapping, Sequence
from datetime import date, timedelta
from uuid import UUID

from sqlalchemy import bindparam, text
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.types import Integer, Uuid

from cellscribe.core.ids import uuid7
from cellscribe.modules.analysis.engine.groups import Folded
from cellscribe.modules.analysis.engine.scope import covers
from cellscribe.modules.analysis.models import RunRow
from cellscribe.modules.analysis.schemas import RunScope

DAY_VIEW_RUNS = text(
    "SELECT id, scope, finished_at FROM analysis.run WHERE workspace_id = core.current_workspace() "
    "AND day = :day AND state = 'done' AND superseded_by IS NULL ORDER BY finished_at DESC, id DESC"
)
PREVIOUS_ISSUES = text(
    "SELECT run_id, cell_id, slot, episode_id FROM analysis.issue "
    "WHERE workspace_id = core.current_workspace() "
    "AND day = :day AND run_id = ANY(:runs) AND cell_id = ANY(:cells)"
).bindparams(bindparam("runs", type_=ARRAY(Uuid())), bindparam("cells", type_=ARRAY(Integer())))
STARTED_ON = text(
    "SELECT cell_id, slot, id FROM analysis.episode WHERE workspace_id = core.current_workspace() "
    "AND started_on = :day AND cell_id = ANY(:cells)"
).bindparams(bindparam("cells", type_=ARRAY(Integer())))
INSERT_EPISODE = text(
    "INSERT INTO analysis.episode (id, workspace_id, cell_id, slot, started_on, worst_value) "
    "VALUES (:id, core.current_workspace(), :cell, :slot, :day, :worst)"
)
WORST = text(
    "UPDATE analysis.episode SET worst_value = CASE WHEN worst_value IS NULL THEN :value "
    "WHEN :higher THEN least(worst_value, :value) ELSE greatest(worst_value, :value) END "
    "WHERE workspace_id = core.current_workspace() AND id = :id"
)
EPISODE_DAYS = text(
    "SELECT id, started_on FROM analysis.episode WHERE workspace_id = core.current_workspace() "
    "AND id = ANY(:ids)"
).bindparams(bindparam("ids", type_=ARRAY(Uuid())))
SET_GROUP = text(
    "UPDATE analysis.episode SET group_id = :group WHERE workspace_id = core.current_workspace() AND id = :id"
)
INSERT_GROUP = text(
    "INSERT INTO analysis.episode_group (id, workspace_id, run_id, name, severity, started_on, cell_count, "
    "impact, site_count, kpi_slots, family) VALUES (:id, core.current_workspace(), :run, :name, :severity, "
    ":started_on, :cells, :impact, :sites, :slots, :family)"
)
SET_GROUP_CAUSE = text(
    "UPDATE analysis.episode_group SET cause_code = :code, confidence_pct = :percent "
    "WHERE workspace_id = core.current_workspace() AND id = :id"
)
CLOSE = text(
    "UPDATE analysis.episode e SET ended_on = :last WHERE e.workspace_id = core.current_workspace() "
    "AND e.ended_on IS NULL AND (SELECT max(i.day) FROM analysis.issue i JOIN analysis.run r "
    "ON r.workspace_id = i.workspace_id AND r.id = i.run_id WHERE i.workspace_id = e.workspace_id "
    "AND i.episode_id = e.id AND r.state = 'done' AND r.superseded_by IS NULL) = :last "
    "RETURNING e.id, e.group_id"
)
CLOSE_GROUPS = text(
    "UPDATE analysis.episode_group g SET ended_on = :last WHERE g.workspace_id = core.current_workspace() "
    "AND g.id = ANY(:groups) AND g.ended_on IS NULL AND NOT EXISTS (SELECT 1 FROM analysis.episode e "
    "WHERE e.workspace_id = g.workspace_id AND e.group_id = g.id AND e.ended_on IS NULL)"
).bindparams(bindparam("groups", type_=ARRAY(Uuid())))


async def previous_links(
    session: AsyncSession, day: date, cells: Sequence[int]
) -> dict[tuple[int, int], UUID]:
    before = day - timedelta(days=1)
    runs = [
        (row.id, RunScope.from_json(row.scope))
        for row in (await session.execute(DAY_VIEW_RUNS, {"day": before})).all()
    ]
    if not runs or not cells:
        return {}
    rows = await session.execute(
        PREVIOUS_ISSUES, {"day": before, "runs": [each[0] for each in runs], "cells": list(cells)}
    )
    seen = {(row.run_id, row.cell_id, row.slot): row.episode_id for row in rows.all()}
    return {key: link for key, link in _winners(runs, seen).items() if link is not None}


def _winners(
    runs: Sequence[tuple[UUID, RunScope]], seen: Mapping[tuple[UUID, int, int], UUID | None]
) -> dict[tuple[int, int], UUID | None]:
    pairs = {(cell, slot) for _, cell, slot in seen}
    won: dict[tuple[int, int], UUID | None] = {}
    for cell, slot in pairs:
        for run_id, scope in runs:
            if covers(scope, cell, slot):
                won[(cell, slot)] = seen.get((run_id, cell, slot))
                break
    return won


async def started_today(
    session: AsyncSession, day: date, cells: Sequence[int]
) -> dict[tuple[int, int], UUID]:
    rows = await session.execute(STARTED_ON, {"day": day, "cells": list(cells)})
    return {(row.cell_id, row.slot): row.id for row in rows.all()}


async def new_episode(session: AsyncSession, cell: int, slot: int, day: date, worst: float) -> UUID:
    episode = uuid7()
    await session.execute(
        INSERT_EPISODE, {"id": episode, "cell": cell, "slot": slot, "day": day, "worst": worst}
    )
    return episode


async def touch_worst(session: AsyncSession, episode: UUID, value: float, higher_is_better: bool) -> None:
    await session.execute(WORST, {"id": episode, "value": value, "higher": higher_is_better})


async def started_on_of(session: AsyncSession, ids: Sequence[UUID]) -> dict[UUID, date]:
    rows = await session.execute(EPISODE_DAYS, {"ids": list(ids)})
    return {row.id: row.started_on for row in rows.all()}


async def set_episode_groups(session: AsyncSession, links: Mapping[UUID, UUID | None]) -> None:
    rows = [{"id": episode, "group": group} for episode, group in links.items()]
    if rows:
        await session.execute(SET_GROUP, rows)


async def insert_group(session: AsyncSession, run: RunRow, name: str, folded: Folded) -> UUID:
    group = uuid7()
    values = {
        "id": group,
        "run": run.id,
        "name": name,
        "severity": folded.severity,
        "started_on": folded.started_on,
        "cells": folded.cell_count,
        "impact": folded.impact,
        "sites": folded.site_count,
        "slots": list(folded.slots),
        "family": folded.family,
    }
    await session.execute(INSERT_GROUP, values)
    return group


async def set_group_cause(session: AsyncSession, group: UUID, code: str | None, percent: int | None) -> None:
    await session.execute(SET_GROUP_CAUSE, {"id": group, "code": code, "percent": percent})


async def close_episodes(session: AsyncSession, last: date) -> int:
    rows = (await session.execute(CLOSE, {"last": last})).all()
    groups = sorted({row.group_id for row in rows if row.group_id is not None})
    if groups:
        await session.execute(CLOSE_GROUPS, {"last": last, "groups": groups})
    return len(rows)


# Episode rows: the day view's links, new episodes, the worst value, groups and closing at the end of a run.
