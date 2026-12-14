from collections.abc import Sequence
from datetime import date
from uuid import UUID

from sqlalchemy import bindparam, text
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.types import DateTime, Integer, SmallInteger

from cellscribe.core.zones import day_start, zone_on
from cellscribe.modules.normalisation.analysis_types import CellSlot, FactSource

SOURCES = text(
    "SELECT DISTINCT ON (lr.cell_id, s.slot) lr.cell_id, s.slot, l.id AS load_id, f.name, lr.file_row "
    "FROM kpi.load_row lr JOIN intake.load l ON l.workspace_id = lr.workspace_id AND l.id = lr.load_id "
    "AND l.state = 'loaded' JOIN intake.file f ON f.workspace_id = l.workspace_id AND f.id = l.file_id "
    "CROSS JOIN LATERAL unnest(l.slots) AS s(slot) "
    "WHERE lr.workspace_id = core.current_workspace() AND lr.day = :start "
    "AND lr.cell_id = ANY(:cells) AND s.slot = ANY(:slots) "
    "ORDER BY lr.cell_id, s.slot, l.started_at DESC, l.id DESC"
).bindparams(
    bindparam("start", type_=DateTime(timezone=True)),
    bindparam("cells", type_=ARRAY(Integer())),
    bindparam("slots", type_=ARRAY(SmallInteger())),
)


async def fact_sources(
    session: AsyncSession, day: date, cells: Sequence[int], slots: Sequence[int]
) -> dict[CellSlot, FactSource]:
    if not cells or not slots:
        return {}
    start = day_start(day, await zone_on(session, day))
    rows = (
        await session.execute(SOURCES, {"start": start, "cells": list(cells), "slots": list(slots)})
    ).all()
    return {
        (int(r.cell_id), int(r.slot)): FactSource(
            int(r.cell_id), int(r.slot), day, UUID(str(r.load_id)), r.name, int(r.file_row)
        )
        for r in rows
    }


# Where each fact came from: the newest loaded file that carries the slot for the cell and day, and its row.
