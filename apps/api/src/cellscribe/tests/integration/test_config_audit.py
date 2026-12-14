from uuid import UUID

import pytest
from psycopg import sql

from cellscribe.core.db.audit import ALL_ROW_AUDITED
from cellscribe.tests.integration import seed
from cellscribe.tests.integration.audit_tools import actions, fresh_workspace, verdict
from cellscribe.tests.integration.calls import As, refusal, run, scalar
from cellscribe.tests.integration.harness import Admin, Database
from cellscribe.tests.integration.samples import Row, sample_row, tenant_tables
from cellscribe.tests.integration.samples import seed as seed_row

pytestmark = pytest.mark.integration

DECIDED = ("decision", "decided_by", "decided_at")

TRIGGERS = """
SELECT c.oid::regclass::text FROM pg_trigger t JOIN pg_class c ON c.oid = t.tgrelid
 WHERE t.tgname = c.relname || '_row_audit' AND NOT t.tgisinternal AND t.tgenabled = 'O'
"""
IDENTITY_COLUMNS = """
SELECT a.attrelid::regclass::text, a.attname FROM pg_attribute a
 WHERE a.attrelid = %s::regclass AND a.attidentity <> '' AND NOT a.attisdropped
   AND (has_column_privilege('cs_app', a.attrelid, a.attname, 'INSERT')
        OR has_column_privilege('cs_app', a.attrelid, a.attname, 'UPDATE'))
"""


def _updatable_column(admin: Admin, table: str) -> str:
    row = admin.execute(
        "SELECT a.attname FROM pg_attribute a WHERE a.attrelid = %s::regclass AND a.attnum > 0 "
        "AND NOT a.attisdropped AND has_column_privilege('cs_app', a.attrelid, a.attname, 'UPDATE') "
        "ORDER BY a.attnum LIMIT 1",
        (table,),
    ).fetchone()
    assert row is not None, table
    return str(row[0])


def _changeable(admin: Admin, table: str, workspace: UUID) -> Row:
    row = sample_row(admin, table, workspace)
    if table != "workflow.approval":
        return row
    kept = {name: value for name, value in row.values.items() if name not in DECIDED}
    return Row(table, {**kept, "status": "pending"})


def _touch(admin: Admin, table: str, workspace: UUID) -> str:
    column = sql.Identifier(_updatable_column(admin, table))
    statement = sql.SQL("UPDATE {} SET {} = {} WHERE workspace_id = :w").format(
        sql.Identifier(*table.split(".")), column, column
    )
    return statement.as_string(admin)


def test_every_listed_table_carries_the_row_audit_trigger(database: Database) -> None:
    with database.admin() as admin:
        found = {str(row[0]) for row in admin.execute(TRIGGERS)}
    assert sorted(set(ALL_ROW_AUDITED) - found) == []


@pytest.mark.parametrize("table", sorted(ALL_ROW_AUDITED))
def test_a_change_by_the_application_adds_exactly_one_event(database: Database, table: str) -> None:
    workspace = fresh_workspace(database)
    with database.admin() as admin:
        seed_row(admin, _changeable(admin, table, workspace))
        statement = _touch(admin, table, workspace)
    assert run(database, statement, {"w": workspace}, As(workspace=workspace)) == 1
    with database.admin() as admin:
        assert actions(admin, workspace) == [f"{table}.update"]
        detail = admin.execute(
            "SELECT target LIKE %s, actor FROM audit.event WHERE workspace_id = %s", (f"{table}:%", workspace)
        ).fetchone()
    assert detail == (True, "system")
    assert verdict(database, workspace) == (1, 1, None, None)


def test_no_identity_key_of_a_tenant_table_is_written_by_the_application(database: Database) -> None:
    with database.admin() as admin:
        tables = tenant_tables(admin)
        writable = [row for table in tables for row in admin.execute(IDENTITY_COLUMNS, (table,)).fetchall()]
    assert writable == []


def test_a_cell_key_cannot_be_chosen_to_probe_another_workspace(database: Database) -> None:
    with database.admin() as admin:
        workspace = seed.workspace(admin, seed.organisation(admin))
    probe = (
        "INSERT INTO net.cell (id, workspace_id, name, rat, first_seen, last_seen) OVERRIDING SYSTEM VALUE "
        "VALUES (1, :w, 'probe', 'LTE', current_date, current_date)"
    )
    assert refusal(run(database, probe, {"w": workspace}, As(workspace=workspace))) == "42501"
    plain = (
        "INSERT INTO net.cell (workspace_id, name, rat, first_seen, last_seen) "
        "VALUES (:w, 'plain', 'LTE', current_date, current_date)"
    )
    assert run(database, plain, {"w": workspace}, As(workspace=workspace)) == 1


def test_a_taken_email_gives_a_generic_conflict(database: Database) -> None:
    with database.admin() as admin:
        taken = admin.execute("SELECT email FROM core.app_user WHERE id = %s", (seed.user(admin),)).fetchone()
    assert taken is not None
    subject = "SELECT core.user_id_for_subject('https://other.test', 'new-subject', :e, true, 'X')"
    assert refusal(scalar(database, subject, {"e": str(taken[0]).upper()})) == "CS409"


# Row audit of security and configuration tables, closed identity keys and no email oracle at sign-in.
