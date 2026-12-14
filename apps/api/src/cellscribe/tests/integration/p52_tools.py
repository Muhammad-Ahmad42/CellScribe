import hashlib
from collections.abc import Iterator
from contextlib import contextmanager
from dataclasses import dataclass
from uuid import UUID

import psycopg

from cellscribe.core.ids import uuid7
from cellscribe.tests.integration.harness import Admin, Database, migrate
from cellscribe.tests.integration.migration_tools import new_workspace, scratch_database

HOLD = "UPDATE core.workspace SET settings = settings || '{\"retention_hold\": true}' WHERE id = %s"
ENTRY = (
    "INSERT INTO core.job (workspace_id, kind, payload, dedupe_key, failed_at) "
    "VALUES (%s, 'load', '{}', %s, %s)"
)


@dataclass(frozen=True)
class World:
    workspace: UUID
    source: UUID
    file: UUID
    load: UUID
    cell: int


def add_world(admin: Admin, workspace: UUID | None = None, usual_arrival: str | None = None) -> World:
    ws = workspace or new_workspace(admin)
    source, file, load = uuid7(), uuid7(), uuid7()
    admin.execute(
        "INSERT INTO intake.source (id, workspace_id, kind, name, usual_arrival, created_at) "
        "VALUES (%s, %s, 'upload', 'Uploads', %s, now() - interval '10 days')",
        (source, ws, usual_arrival),
    )
    admin.execute(
        "INSERT INTO intake.file (id, workspace_id, source_id, name, size_bytes, sha256, object_key) "
        "VALUES (%s, %s, %s, 'a.csv', 10, %s, 'k')",
        (file, ws, source, hashlib.sha256(file.bytes).digest()),
    )
    admin.execute(
        "INSERT INTO intake.load (id, workspace_id, file_id, source_id) VALUES (%s, %s, %s, %s)",
        (load, ws, file, source),
    )
    row = admin.execute(
        "INSERT INTO net.cell (workspace_id, name, rat, first_seen, last_seen) "
        "VALUES (%s, %s, 'NR', current_date, current_date) RETURNING id",
        (ws, f"cell-{uuid7()}"),
    ).fetchone()
    assert row is not None
    return World(ws, source, file, load, int(str(row[0])))


def add_everything(admin: Admin, world: World, age: str = "0 seconds") -> None:
    test, imported = uuid7(), uuid7()
    admin.execute(
        "INSERT INTO intake.source_test (id, workspace_id, source_id, state, finished_at, started_at) "
        "VALUES (%s, %s, %s, 'passed', now(), now() - %s::interval)",
        (test, world.workspace, world.source, age),
    )
    admin.execute(
        "INSERT INTO intake.source_test_reject (workspace_id, test_id, row_number, reason_code) "
        "VALUES (%s, %s, 1, 'bad_date')",
        (world.workspace, test),
    )
    admin.execute(
        "INSERT INTO net.topology_import (id, workspace_id, file_name, sha256, size_bytes) "
        "VALUES (%s, %s, 's.csv', %s, 5) ON CONFLICT DO NOTHING",
        (imported, world.workspace, hashlib.sha256(imported.bytes).digest()),
    )
    admin.execute(
        "INSERT INTO net.topology_reject "
        "(workspace_id, import_id, row_number, column_name, reason_code, created_at) "
        "VALUES (%s, %s, 2, 'Site', 'missing_site', now() - %s::interval)",
        (world.workspace, imported, age),
    )
    admin.execute(
        "INSERT INTO intake.duplicate (id, workspace_id, source_id, file_name, via, duplicate_of, "
        "request_key, received_at) VALUES (%s, %s, %s, 'a.csv', 'upload', %s, %s, now() - %s::interval)",
        (uuid7(), world.workspace, world.source, world.file, f"key-{uuid7()}", age),
    )
    admin.execute(
        "INSERT INTO kpi.load_row (workspace_id, load_id, cell_id, day, file_row) "
        "VALUES (%s, %s, %s, now() - %s::interval, 3)",
        (world.workspace, world.load, world.cell, age),
    )


def hold(admin: Admin, workspace: UUID) -> None:
    admin.execute(HOLD, (workspace,))


@contextmanager
def migrated_scratch(database: Database, revision: str = "head") -> Iterator[str]:
    with scratch_database(database) as name:
        migrate(database, revision, name)
        yield name


def login(database: Database, user: str, name: str) -> psycopg.Connection[tuple[object, ...]]:
    return psycopg.connect(
        host=database.host,
        port=database.port,
        user=user,
        password=database.passwords[user],
        dbname=name,
        autocommit=True,
    )


# Helpers for the batch 5.2 migration tests: a scratch database and one row of every new table.
