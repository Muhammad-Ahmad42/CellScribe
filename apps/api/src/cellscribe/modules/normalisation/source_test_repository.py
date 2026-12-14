import json
from collections.abc import Sequence
from dataclasses import dataclass
from datetime import date, datetime
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.normalisation.staging import Reject

REJECT_BATCH = 1000
INSERT = text(
    "INSERT INTO intake.source_test (id, workspace_id, source_id, draft, draft_columns, state, step, "
    "file_id, file_name, created_by) VALUES (:id, core.current_workspace(), :source, :draft, "
    "CAST(:columns AS jsonb), 'running', 'checking_file', :file, :name, core.current_user_id()) "
    "ON CONFLICT (workspace_id, source_id) WHERE state = 'running' DO NOTHING RETURNING id"
)
SET_JOB = text(
    "UPDATE intake.source_test SET job_id = :job WHERE id = :id AND workspace_id = core.current_workspace()"
)
READ = text(
    "SELECT id, source_id, draft, draft_columns, state, step, file_id, file_name, columns_found, "
    "columns_mapped, rows_read, rows_rejected, cells, first_day, last_day, reason, job_id, created_by, "
    "started_at, finished_at FROM intake.source_test "
    "WHERE workspace_id = core.current_workspace() AND id = :id "
    "AND (CAST(:source AS uuid) IS NULL OR source_id = CAST(:source AS uuid))"
)
FINISH = text(
    "UPDATE intake.source_test SET state = :state, step = NULL, columns_found = :found, "
    "columns_mapped = :mapped, rows_read = :rows, rows_rejected = :rejected, cells = :cells, "
    "first_day = :first, last_day = :last, reason = :reason, finished_at = now() "
    "WHERE id = :id AND workspace_id = core.current_workspace() AND state = 'running' RETURNING id"
)
ADD_REJECT = text(
    "INSERT INTO intake.source_test_reject "
    "(workspace_id, test_id, row_number, column_name, reason_code, detail) "
    "VALUES (core.current_workspace(), :test, :row, :column, :code, :detail)"
)
REJECTS = text(
    "SELECT id, row_number, column_name, reason_code, detail FROM intake.source_test_reject "
    "WHERE workspace_id = core.current_workspace() AND test_id = :test "
    "AND (CAST(:row AS integer) IS NULL OR (row_number, id) > (CAST(:row AS integer), CAST(:id AS bigint))) "
    "ORDER BY row_number, id LIMIT :limit"
)
EXPIRE = text(
    "UPDATE intake.source_test SET state = 'failed', step = NULL, reason = 'file_unreadable', "
    "finished_at = now() "
    "WHERE workspace_id = core.current_workspace() AND source_id = :source AND state = 'running' "
    "AND started_at < now() - interval '30 minutes'"
)
NAMES = text(
    "SELECT id, file_name FROM intake.source_test "
    "WHERE workspace_id = core.current_workspace() AND id = ANY(:ids) AND file_name IS NOT NULL"
)


@dataclass(frozen=True)
class SourceTestRow:
    id: UUID
    source_id: UUID
    draft: bool
    draft_columns: list[dict[str, object]] | None
    state: str
    step: str | None
    file_id: UUID | None
    file_name: str | None
    columns_found: int | None
    columns_mapped: int | None
    rows_read: int | None
    rows_rejected: int | None
    cells: int | None
    first_day: date | None
    last_day: date | None
    reason: str | None
    job_id: int | None
    created_by: UUID | None
    started_at: datetime
    finished_at: datetime | None


@dataclass(frozen=True)
class Finished:
    state: str
    found: int | None
    mapped: int | None
    rows: int | None
    rejected: int | None
    cells: int | None
    first: date | None
    last: date | None
    reason: str | None


@dataclass(frozen=True)
class NewTest:
    id: UUID
    source_id: UUID
    columns: Sequence[dict[str, object]] | None
    file_id: UUID | None
    file_name: str


async def expire_stale(session: AsyncSession, source_id: UUID) -> None:
    await session.execute(EXPIRE, {"source": source_id})


async def insert_test(session: AsyncSession, new: NewTest) -> bool:
    values = {
        "id": new.id,
        "source": new.source_id,
        "draft": new.columns is not None,
        "columns": None if new.columns is None else json.dumps(list(new.columns)),
        "file": new.file_id,
        "name": new.file_name,
    }
    return (await session.execute(INSERT, values)).first() is not None


async def set_job(session: AsyncSession, test_id: UUID, job: int) -> None:
    await session.execute(SET_JOB, {"id": test_id, "job": job})


async def read_test(session: AsyncSession, test_id: UUID, source_id: UUID | None) -> SourceTestRow | None:
    row = (await session.execute(READ, {"id": test_id, "source": source_id})).mappings().first()
    return None if row is None else SourceTestRow(**dict(row))


async def finish_test(session: AsyncSession, test_id: UUID, done: Finished) -> bool:
    values = {
        "id": test_id,
        "state": done.state,
        "found": done.found,
        "mapped": done.mapped,
        "rows": done.rows,
        "rejected": done.rejected,
        "cells": done.cells,
        "first": done.first,
        "last": done.last,
        "reason": done.reason,
    }
    return (await session.execute(FINISH, values)).first() is not None


async def add_rejects(session: AsyncSession, test_id: UUID, rejects: Sequence[Reject]) -> None:
    for start in range(0, len(rejects), REJECT_BATCH):
        rows = [
            {
                "test": test_id,
                "row": each.row_number,
                "column": each.column_name,
                "code": each.code,
                "detail": each.detail,
            }
            for each in rejects[start : start + REJECT_BATCH]
        ]
        await session.execute(ADD_REJECT, rows)


@dataclass(frozen=True)
class RejectRow:
    id: int
    row_number: int
    column_name: str | None
    reason_code: str
    detail: str | None


async def read_rejects(
    session: AsyncSession, test_id: UUID, after: tuple[int, int] | None, limit: int
) -> list[RejectRow]:
    values = {
        "test": test_id,
        "row": None if after is None else after[0],
        "id": None if after is None else after[1],
        "limit": limit,
    }
    return [RejectRow(**dict(row)) for row in (await session.execute(REJECTS, values)).mappings()]


async def names_of_tests(session: AsyncSession, ids: list[UUID]) -> dict[UUID, str]:
    return {row.id: row.file_name for row in (await session.execute(NAMES, {"ids": ids})).all()}


# The source test tables: the running row, its result and the would-be rejects.
