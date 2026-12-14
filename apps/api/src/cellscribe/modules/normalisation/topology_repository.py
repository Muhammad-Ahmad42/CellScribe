from dataclasses import dataclass
from datetime import datetime
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.normalisation.topology_parse import TopologyReject

REJECT_BATCH = 1000
INSERT = text(
    "INSERT INTO net.topology_import "
    "(id, workspace_id, file_name, sha256, size_bytes, object_key, imported_by) "
    "VALUES (:id, core.current_workspace(), :name, :sha256, :size, :key, core.current_user_id())"
)
SET_JOB = text(
    "UPDATE net.topology_import SET job_id = :job WHERE id = :id AND workspace_id = core.current_workspace()"
)
READ = text(
    "SELECT id, file_name, size_bytes, object_key, state, failure_code, job_id, sites, sites_added, cells, "
    "cells_updated, groups, rows_rejected, imported_by, started_at, finished_at FROM net.topology_import "
    "WHERE workspace_id = core.current_workspace() AND id = :id"
)
LIST = text(
    "SELECT id, file_name, size_bytes, object_key, state, failure_code, job_id, sites, sites_added, cells, "
    "cells_updated, groups, rows_rejected, imported_by, started_at, finished_at FROM net.topology_import "
    "WHERE workspace_id = core.current_workspace() AND (CAST(:at AS timestamptz) IS NULL "
    "OR (started_at, id) < (CAST(:at AS timestamptz), CAST(:id AS uuid))) "
    "ORDER BY started_at DESC, id DESC LIMIT :limit"
)
TOTALS = text(
    "SELECT (SELECT count(*) FROM net.site WHERE workspace_id = core.current_workspace()) AS sites, "
    "(SELECT count(*) FROM net.cell WHERE workspace_id = core.current_workspace()) AS cells, "
    "(SELECT count(*) FROM net.cell_group WHERE workspace_id = core.current_workspace()) AS groups"
)
IMPORTED = text(
    "UPDATE net.topology_import SET state = 'imported', rows_read = :rows, sites = :sites, "
    "sites_added = :sites_added, cells = :cells, cells_updated = :cells_updated, groups = :groups, "
    "rows_rejected = :rejected, finished_at = now() "
    "WHERE id = :id AND workspace_id = core.current_workspace() AND state = 'checking' RETURNING id"
)
FAILED = text(
    "UPDATE net.topology_import SET state = 'failed', failure_code = :code, finished_at = now() "
    "WHERE id = :id AND workspace_id = core.current_workspace() AND state = 'checking' RETURNING id"
)
ADD_REJECT = text(
    "INSERT INTO net.topology_reject (workspace_id, import_id, row_number, column_name, reason_code) "
    "VALUES (core.current_workspace(), :import, :row, :column, :code)"
)
REJECTS = text(
    "SELECT id, row_number, column_name, reason_code FROM net.topology_reject "
    "WHERE workspace_id = core.current_workspace() AND import_id = :import "
    "AND (CAST(:row AS integer) IS NULL OR (row_number, id) > (CAST(:row AS integer), CAST(:id AS bigint))) "
    "ORDER BY row_number, id LIMIT :limit"
)
NAMES = text(
    "SELECT id, file_name FROM net.topology_import WHERE workspace_id = core.current_workspace() "
    "AND id = ANY(:ids)"
)


@dataclass(frozen=True)
class ImportRow:
    id: UUID
    file_name: str
    size_bytes: int
    object_key: str | None
    state: str
    failure_code: str | None
    job_id: int | None
    sites: int | None
    sites_added: int | None
    cells: int | None
    cells_updated: int | None
    groups: int | None
    rows_rejected: int | None
    imported_by: UUID | None
    started_at: datetime
    finished_at: datetime | None


@dataclass(frozen=True)
class NewImport:
    id: UUID
    name: str
    sha256: bytes
    size: int
    key: str


@dataclass(frozen=True)
class Counts:
    rows: int
    sites: int
    sites_added: int
    cells: int
    cells_updated: int
    groups: int
    rejected: int


async def insert_import(session: AsyncSession, new: NewImport) -> None:
    values = {"id": new.id, "name": new.name, "sha256": new.sha256, "size": new.size, "key": new.key}
    await session.execute(INSERT, values)


async def set_job(session: AsyncSession, import_id: UUID, job: int) -> None:
    await session.execute(SET_JOB, {"id": import_id, "job": job})


async def read_import(session: AsyncSession, import_id: UUID) -> ImportRow | None:
    row = (await session.execute(READ, {"id": import_id})).mappings().first()
    return None if row is None else ImportRow(**dict(row))


async def list_imports(
    session: AsyncSession, after: tuple[datetime, UUID] | None, limit: int
) -> list[ImportRow]:
    values = {
        "at": None if after is None else after[0],
        "id": None if after is None else after[1],
        "limit": limit,
    }
    return [ImportRow(**dict(row)) for row in (await session.execute(LIST, values)).mappings()]


async def totals(session: AsyncSession) -> tuple[int, int, int]:
    row = (await session.execute(TOTALS)).one()
    return int(row.sites), int(row.cells), int(row.groups)


async def mark_imported(session: AsyncSession, import_id: UUID, counts: Counts) -> bool:
    values = {
        "id": import_id,
        "rows": counts.rows,
        "sites": counts.sites,
        "sites_added": counts.sites_added,
        "cells": counts.cells,
        "cells_updated": counts.cells_updated,
        "groups": counts.groups,
        "rejected": counts.rejected,
    }
    return (await session.execute(IMPORTED, values)).first() is not None


async def mark_failed(session: AsyncSession, import_id: UUID, code: str) -> bool:
    return (await session.execute(FAILED, {"id": import_id, "code": code})).first() is not None


async def add_rejects(session: AsyncSession, import_id: UUID, rejects: list[TopologyReject]) -> None:
    for start in range(0, len(rejects), REJECT_BATCH):
        rows = [
            {"import": import_id, "row": each.row, "column": each.column, "code": each.code}
            for each in rejects[start : start + REJECT_BATCH]
        ]
        await session.execute(ADD_REJECT, rows)


@dataclass(frozen=True)
class RejectRow:
    id: int
    row_number: int
    column_name: str
    reason_code: str


async def read_rejects(
    session: AsyncSession, import_id: UUID, after: tuple[int, int] | None, limit: int
) -> list[RejectRow]:
    values = {
        "import": import_id,
        "row": None if after is None else after[0],
        "id": None if after is None else after[1],
        "limit": limit,
    }
    return [RejectRow(**dict(row)) for row in (await session.execute(REJECTS, values)).mappings()]


async def names_of_imports(session: AsyncSession, ids: list[UUID]) -> dict[UUID, str]:
    return {row.id: row.file_name for row in (await session.execute(NAMES, {"ids": ids})).all()}


# The site list import tables: the import row and its state, its counts, its rejected rows and the totals.
