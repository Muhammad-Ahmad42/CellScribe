from dataclasses import dataclass
from datetime import datetime, timedelta
from typing import Any
from uuid import UUID

from sqlalchemy import RowMapping
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.changes import verification_repository as verifications
from cellscribe.modules.changes.common import Acceptance, CellRef, JobRef, KpiRef, person
from cellscribe.modules.changes.schemas import (
    ChangeDetail,
    ChangeRow,
    ChangeRunning,
    VerdictState,
    VerificationRef,
)
from cellscribe.modules.changes.verification_repository import Running
from cellscribe.modules.normalisation import service as normalisation
from cellscribe.modules.workflow import service as workflow

Row = RowMapping
SHOWN = 10


@dataclass(frozen=True)
class Lookups:
    names: dict[UUID, str]
    cells: dict[int, CellRef]
    kpis: dict[str, KpiRef]
    running: dict[UUID, Running]


async def lookups(session: AsyncSession, rows: list[Row]) -> Lookups:
    ids = sorted({cell for each in rows for cell in each["cell_ids"]})
    named = await normalisation.cell_names(session, ids) if ids else {}
    catalogue = await normalisation.kpi_catalogue(session, with_retired=True)
    return Lookups(
        await workflow.member_names(session),
        {n.id: CellRef(id=n.id, name=n.name) for n in named.values()},
        {k.code: KpiRef(code=k.code, name=k.name, unit=k.unit, better=k.better) for k in catalogue},
        await verifications.running(session, [each["id"] for each in rows]),
    )


def acceptance(look: Lookups, by: UUID | None, at: datetime | None) -> Acceptance | None:
    who = person(look.names, by)
    return None if who is None or at is None else Acceptance(by=who, at=at)


def state_of(row: Row, running: bool) -> VerdictState | None:
    if row["status"] == "cancelled":
        return None
    if running:
        return "checking"
    return row["verdict"] if row["v_id"] is not None else "waiting_for_window"


def _fields(row: Row, look: Lookups) -> tuple[dict[str, Any], list[CellRef]]:
    done = row["done_at"]
    cells = sorted((look.cells[c] for c in row["cell_ids"] if c in look.cells), key=lambda each: each.name)
    return {
        "id": row["id"],
        "summary": row["title"],
        "ticket_ref": row["ticket_ref"],
        "status": row["status"],
        "planned_at": row["planned_at"],
        "done_at": done,
        "window_days": row["window_days"],
        "after_window_end": None if done is None else done + timedelta(days=row["window_days"]),
        "cell_count": len(row["cell_ids"]),
        "target_kpi": look.kpis.get(row["target_kpi"]) if row["target_kpi"] else None,
        "verdict_state": state_of(row, row["id"] in look.running),
        "accepted": acceptance(look, row["accepted_by"], row["accepted_at"]),
        "origin": row["origin"],
        "email_id": row["email_id"],
        "registered_by": None if row["origin"] == "email" else person(look.names, row["created_by"]),
        "registered_at": row["created_at"],
    }, cells


def row_view(row: Row, look: Lookups) -> ChangeRow:
    fields, cells = _fields(row, look)
    return ChangeRow.model_validate({**fields, "cells": cells[:SHOWN]})


def detail_view(row: Row, look: Lookups, history: list[Row]) -> ChangeDetail:
    fields, cells = _fields(row, look)
    running = look.running.get(row["id"])
    refs = [
        VerificationRef(
            id=each["id"],
            verdict=each["verdict"],
            decided_at=each["computed_at"],
            accepted=acceptance(look, each["accepted_by"], each["accepted_at"]),
        )
        for each in history
    ]
    now = None if running is None else ChangeRunning(job=JobRef(id=str(running.job_id)), step=running.step)
    extra = {"cells": cells, "rollback": row["rollback_plan"], "verifications": refs, "running": now}
    return ChangeDetail.model_validate({**fields, **extra})


# A change row as D9 and D10 read it: cells by name, the KPI it targets, its verdict state and acceptance.
