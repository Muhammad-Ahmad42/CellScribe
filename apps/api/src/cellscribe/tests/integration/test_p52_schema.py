import hashlib
from collections.abc import Iterator

import psycopg
import pytest

from cellscribe.core.ids import uuid7
from cellscribe.tests.integration.harness import Admin, Database
from cellscribe.tests.integration.p52_tools import World, add_world

pytestmark = pytest.mark.integration

COLUMNS = """
SELECT column_name, data_type, is_nullable, column_default FROM information_schema.columns
 WHERE table_schema = %s AND table_name = %s AND column_name = ANY(%s) ORDER BY column_name
"""
EXPECTED: dict[tuple[str, str], dict[str, tuple[str, str, str | None]]] = {
    ("intake", "load"): {
        "slots": ("ARRAY", "YES", None),
        "failure_code": ("text", "YES", None),
        "slash_zero": ("integer", "NO", "0"),
        "nil": ("integer", "NO", "0"),
        "columns_unmapped": ("integer", "NO", "0"),
    },
    ("kpi", "cell_day"): {"why": ("ARRAY", "YES", None)},
    ("kpi", "load_row"): {
        "load_id": ("uuid", "NO", None),
        "cell_id": ("integer", "NO", None),
        "day": ("timestamp with time zone", "NO", None),
        "file_row": ("integer", "NO", None),
    },
    ("intake", "duplicate"): {
        "via": ("text", "NO", None),
        "duplicate_of": ("uuid", "NO", None),
        "request_key": ("text", "NO", None),
        "received_at": ("timestamp with time zone", "NO", "now()"),
    },
    ("net", "topology_import"): {
        "sha256": ("bytea", "NO", None),
        "state": ("text", "NO", "'checking'::text"),
        "sites": ("integer", "YES", None),
        "finished_at": ("timestamp with time zone", "YES", None),
    },
    ("intake", "source_test"): {
        "draft": ("boolean", "NO", "false"),
        "state": ("text", "NO", "'running'::text"),
        "result": ("jsonb", "NO", "'{}'::jsonb"),
        "first_day": ("date", "YES", None),
    },
}


@pytest.fixture
def world(database: Database) -> Iterator[tuple[Admin, World]]:
    with database.admin() as admin:
        yield admin, add_world(admin)


def refused(admin: Admin, statement: str, params: tuple[object, ...]) -> None:
    with pytest.raises(psycopg.errors.CheckViolation):
        admin.execute(statement, params)


def test_new_columns_have_the_stated_types_nullability_and_defaults(database: Database) -> None:
    with database.admin() as admin:
        for (schema, table), columns in EXPECTED.items():
            rows = admin.execute(COLUMNS, (schema, table, list(columns))).fetchall()
            found = {
                str(name): (str(kind), str(null), None if d is None else str(d))
                for name, kind, null, d in rows
            }
            assert found == columns, (schema, table)


def test_the_failure_codes_of_file_and_load_hold_six_values(world: tuple[Admin, World]) -> None:
    admin, w = world
    for code in ("type_not_allowed", "archive_limits", "rows_rejected"):
        admin.execute("UPDATE intake.file SET failure_code = %s WHERE id = %s", (code, w.file))
        admin.execute("UPDATE intake.load SET failure_code = %s WHERE id = %s", (code, w.load))
    refused(admin, "UPDATE intake.file SET failure_code = 'bogus' WHERE id = %s", (w.file,))
    refused(admin, "UPDATE intake.load SET failure_code = 'bogus' WHERE id = %s", (w.load,))
    refused(admin, "UPDATE intake.load SET nil = -1 WHERE id = %s", (w.load,))
    refused(admin, "UPDATE intake.load SET slash_zero = -1 WHERE id = %s", (w.load,))


def test_why_takes_only_the_four_reasons(world: tuple[Admin, World]) -> None:
    admin, w = world
    insert = (
        "INSERT INTO kpi.cell_day (workspace_id, cell_id, period_start, load_id, val, why) "
        "VALUES (%s, %s, %s::timestamptz, %s, '{1,2,3}', %s::smallint[])"
    )
    for n, why in enumerate(("{1,2,3,4}", "{NULL,3}", None)):
        admin.execute(insert, (w.workspace, w.cell, f"2026-12-0{n + 1} 00:00+00", w.load, why))
    for n, why in enumerate(("{0}", "{5}", "{1,9}")):
        refused(admin, insert, (w.workspace, w.cell, f"2026-12-1{n} 00:00+00", w.load, why))


def test_load_row_is_keyed_on_load_cell_and_day_and_needs_real_parents(world: tuple[Admin, World]) -> None:
    admin, w = world
    insert = (
        "INSERT INTO kpi.load_row (workspace_id, load_id, cell_id, day, file_row) "
        "VALUES (%s, %s, %s, '2026-12-01 00:00+00', %s)"
    )
    admin.execute(insert, (w.workspace, w.load, w.cell, 4))
    with pytest.raises(psycopg.errors.UniqueViolation):
        admin.execute(insert, (w.workspace, w.load, w.cell, 5))
    refused(admin, insert.replace("2026-12-01", "2026-12-02"), (w.workspace, w.load, w.cell, 0))
    with pytest.raises(psycopg.errors.ForeignKeyViolation):
        admin.execute(insert, (w.workspace, w.load, w.cell + 9999, 4))
    with pytest.raises(psycopg.errors.ForeignKeyViolation):
        admin.execute(insert, (w.workspace, uuid7(), w.cell, 4))


def test_one_running_test_a_source_and_consistent_states(world: tuple[Admin, World]) -> None:
    admin, w = world
    insert = (
        "INSERT INTO intake.source_test (id, workspace_id, source_id, state, step, finished_at, reason, "
        "draft, draft_columns) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)"
    )
    admin.execute(
        insert, (uuid7(), w.workspace, w.source, "running", "checking_file", None, None, False, None)
    )
    with pytest.raises(psycopg.errors.UniqueViolation):
        admin.execute(insert, (uuid7(), w.workspace, w.source, "running", None, None, None, False, None))
    for state in ("passed", "problems", "failed"):
        admin.execute(insert, (uuid7(), w.workspace, w.source, state, None, "now()", None, False, None))
    for reason in ("no_cell_column", "no_date_column", "no_kpi_column", "file_unreadable"):
        admin.execute(insert, (uuid7(), w.workspace, w.source, "failed", None, "now()", reason, False, None))
    row = (uuid7(), w.workspace, w.source)
    refused(admin, insert, (*row, "bogus", None, "now()", None, False, None))
    refused(admin, insert, (*row, "passed", "reading_rows", "now()", None, False, None))
    refused(admin, insert, (*row, "passed", None, None, None, False, None))
    refused(admin, insert, (*row, "failed", None, "now()", "other", False, None))
    refused(admin, insert, (*row, "failed", None, "now()", None, False, "{}"))
    with pytest.raises(psycopg.errors.ForeignKeyViolation):
        admin.execute(insert, (uuid7(), uuid7(), w.source, "passed", None, "now()", None, False, None))


def test_site_list_rejects_take_the_seven_codes_and_a_column(world: tuple[Admin, World]) -> None:
    admin, w = world
    digest = hashlib.sha256(uuid7().bytes).digest()
    imported = uuid7()
    admin.execute(
        "INSERT INTO net.topology_import (id, workspace_id, file_name, sha256, size_bytes) "
        "VALUES (%s, %s, 'a.csv', %s, 9)",
        (imported, w.workspace, digest),
    )
    insert = (
        "INSERT INTO net.topology_reject (workspace_id, import_id, row_number, column_name, reason_code) "
        "VALUES (%s, %s, %s, %s, %s)"
    )
    codes = (
        "missing_site",
        "missing_coordinates",
        "bad_coordinates",
        "repeated_cell",
        "bad_azimuth",
        "missing_cell_name",
        "unknown_band",
    )
    for n, code in enumerate(codes, start=1):
        admin.execute(insert, (w.workspace, imported, n, "Site", code))
    refused(admin, insert, (w.workspace, imported, 9, "Site", "unknown_cell"))
    refused(admin, insert, (w.workspace, imported, 0, "Site", "missing_site"))
    refused(admin, insert, (w.workspace, imported, 9, "", "missing_site"))
    short = (
        "INSERT INTO net.topology_import (id, workspace_id, file_name, sha256, size_bytes) "
        "VALUES (%s, %s, 'b', %s, 1)"
    )
    refused(admin, short, (uuid7(), w.workspace, b"short"))
    bad = "UPDATE net.topology_import SET state = %s, failure_code = %s, finished_at = %s WHERE id = %s"
    refused(admin, bad, ("imported", "x_failure", "now()", imported))
    refused(admin, bad, ("bogus", None, None, imported))
    refused(admin, bad, ("imported", None, None, imported))
    admin.execute(bad, ("failed", "file_unreadable", "now()", imported))


def test_a_duplicate_counts_once_for_an_earlier_file_and_request_key(world: tuple[Admin, World]) -> None:
    admin, w = world
    insert = (
        "INSERT INTO intake.duplicate (id, workspace_id, source_id, file_name, via, duplicate_of, "
        "request_key) "
        "VALUES (%s, %s, %s, 'a.csv', %s, %s, %s)"
    )
    admin.execute(insert, (uuid7(), w.workspace, w.source, "upload", w.file, "key-1"))
    admin.execute(insert, (uuid7(), w.workspace, w.source, "mailbox", w.file, "key-2"))
    with pytest.raises(psycopg.errors.UniqueViolation):
        admin.execute(insert, (uuid7(), w.workspace, w.source, "upload", w.file, "key-1"))
    refused(admin, insert, (uuid7(), w.workspace, w.source, "mail", w.file, "key-3"))
    refused(admin, insert, (uuid7(), w.workspace, w.source, "upload", w.file, ""))
    with pytest.raises(psycopg.errors.ForeignKeyViolation):
        admin.execute(insert, (uuid7(), w.workspace, w.source, "upload", uuid7(), "key-4"))


# Batch 5.2 schema: columns, checks, keys and indexes of the new tables, proved on the migrated database.
