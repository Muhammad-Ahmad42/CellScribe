from collections.abc import Sequence
from dataclasses import dataclass
from datetime import datetime
from uuid import UUID

from sqlalchemy import RowMapping, bindparam, text
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.types import Integer

COLUMNS = (
    "c.id, c.title, c.cell_ids, c.rollback_plan, c.status, c.planned_at, c.done_at, c.window_days, "
    "c.ticket_ref, c.target_kpi, c.origin, c.email_id, c.created_by, c.created_at, v.id AS v_id, "
    "v.verdict, v.computed_at, v.accepted_by, v.accepted_at"
)
FROM = (
    "FROM workflow.change c LEFT JOIN workflow.verification v ON v.workspace_id = c.workspace_id "
    "AND v.change_id = c.id AND v.latest WHERE c.workspace_id = core.current_workspace()"
)
INSERT = text(
    "INSERT INTO workflow.change (id, workspace_id, title, kind, cell_ids, rollback_plan, status, "
    "planned_at, done_at, window_days, ticket_ref, target_kpi, origin, created_by) "
    "VALUES (:id, core.current_workspace(), :title, 'other', :cells, :rollback, :status, :planned, "
    ":done, :window, :ticket, :target, 'workspace', core.current_user_id())"
).bindparams(bindparam("cells", type_=ARRAY(Integer())))
GET = text(f"SELECT {COLUMNS} {FROM} AND c.id = :id")
PAGE = text(
    f"SELECT {COLUMNS}, count(*) OVER () AS total {FROM} "
    "AND (CAST(:verdict AS text) IS NULL OR (c.status <> 'cancelled' AND "
    "((:verdict = 'waiting' AND v.id IS NULL) OR v.verdict = :verdict))) "
    "ORDER BY COALESCE(c.done_at, c.planned_at) DESC, c.id DESC LIMIT :limit OFFSET :offset"
)
COUNTS = text(
    "SELECT count(*) AS total, count(*) FILTER (WHERE c.status <> 'cancelled' AND v.id IS NULL) AS waiting, "
    "count(*) FILTER (WHERE v.verdict = 'pass') AS pass, count(*) FILTER (WHERE v.verdict = 'fail') AS fail, "
    f"count(*) FILTER (WHERE v.verdict = 'not_enough_data') AS not_enough_data {FROM}"
)
FIELD_CHANGE = text(
    "SELECT id, title, ticket_ref, status, planned_at, done_at, window_days FROM workflow.change "
    "WHERE workspace_id = core.current_workspace() AND id = :id"
)
FIELD_VERIFICATION = text(
    "SELECT id, verdict, computed_at, window_end FROM workflow.verification "
    "WHERE workspace_id = core.current_workspace() AND change_id = :id AND latest "
    "ORDER BY computed_at DESC LIMIT 1"
)


@dataclass(frozen=True)
class NewChange:
    id: UUID
    title: str
    cells: Sequence[int]
    rollback: str | None
    status: str
    planned: datetime | None
    done: datetime | None
    window: int
    ticket: str | None
    target: str | None


@dataclass(frozen=True)
class ChangeRow:
    id: UUID
    summary: str
    ticket_ref: str | None
    status: str
    planned_at: datetime | None
    done_at: datetime | None
    window_days: int


@dataclass(frozen=True)
class VerificationRow:
    id: UUID
    verdict: str
    decided_at: datetime
    window_end: object


async def insert(session: AsyncSession, new: NewChange) -> None:
    await session.execute(
        INSERT,
        {
            "id": new.id,
            "title": new.title,
            "cells": list(new.cells),
            "rollback": new.rollback,
            "status": new.status,
            "planned": new.planned,
            "done": new.done,
            "window": new.window,
            "ticket": new.ticket,
            "target": new.target,
        },
    )


async def get(session: AsyncSession, change_id: UUID) -> RowMapping | None:
    return (await session.execute(GET, {"id": change_id})).mappings().first()


async def page(session: AsyncSession, verdict: str | None, offset: int, limit: int) -> list[RowMapping]:
    given = {"verdict": verdict, "offset": offset, "limit": limit}
    return list((await session.execute(PAGE, given)).mappings().all())


async def counts(session: AsyncSession) -> RowMapping:
    return (await session.execute(COUNTS)).mappings().one()


async def change_row(session: AsyncSession, change_id: UUID) -> ChangeRow | None:
    row = (await session.execute(FIELD_CHANGE, {"id": change_id})).first()
    return None if row is None else ChangeRow(*row)


async def latest_verification(session: AsyncSession, change_id: UUID) -> VerificationRow | None:
    row = (await session.execute(FIELD_VERIFICATION, {"id": change_id})).first()
    return None if row is None else VerificationRow(*row)


# Workflow's reads and writes of workflow.change, for the changes module and the field web reads.
