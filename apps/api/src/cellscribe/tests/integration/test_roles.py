import asyncio

import pytest
from sqlalchemy import text
from sqlalchemy.exc import DBAPIError

from cellscribe.core.ids import uuid7
from cellscribe.core.tenancy import open_transaction
from cellscribe.tests.integration.harness import Database, sessions, sqlstate
from cellscribe.tests.integration.samples import OUR_SCHEMAS

pytestmark = pytest.mark.integration

ATTRIBUTES = """
SELECT rolname, rolsuper, rolbypassrls, rolcanlogin, rolcreaterole, rolcreatedb
  FROM pg_roles WHERE rolname LIKE 'cs\\_%' AND rolname <> 'cs_test_super' ORDER BY rolname
"""
EXPECTED = {
    "cs_app": (False, False, True, False, False),
    "cs_definer": (False, True, False, False, False),
    "cs_migrator": (False, False, True, False, False),
    "cs_operator": (False, False, True, False, False),
    "cs_owner": (False, False, False, False, False),
    "cs_scheduler": (False, False, True, False, False),
    "cs_support": (False, False, True, False, False),
}
FORBIDDEN_FOR_APP = [
    "INSERT INTO core.membership (workspace_id, user_id, role) VALUES (:id, :id, 'viewer')",
    "UPDATE core.membership SET role = 'viewer'",
    "DELETE FROM core.membership",
    "INSERT INTO core.organisation (id, name) VALUES (:id, 'x')",
    "INSERT INTO core.workspace (id, organisation_id, name, data_region) VALUES (:id, :id, 'x', 'eu')",
    "UPDATE core.app_user SET is_support = true",
    "INSERT INTO core.org_admin (organisation_id, user_id) VALUES (:id, :id)",
    "INSERT INTO core.support_grant (id, workspace_id, grantee_id, granted_by, reason, ends_at) "
    "VALUES (:id, :id, :id, :id, 'x', now() + interval '1 hour')",
    "SELECT core.provision_organisation('Org', 'admin@example.com')",
    "SELECT core.set_support_user(:id, true)",
    "SELECT core.support_active(:id)",
    "CREATE TABLE core.intruder (id int)",
]


def test_roles_have_the_attributes_of_07(database: Database) -> None:
    with database.admin() as admin:
        found = {str(row[0]): tuple(row[1:]) for row in admin.execute(ATTRIBUTES).fetchall()}
    assert found == EXPECTED


def test_logins_hold_scram_verifiers_and_still_connect(database: Database) -> None:
    with database.admin() as admin:
        stored = admin.execute(
            "SELECT rolname, rolpassword LIKE 'SCRAM-SHA-256$%%' FROM pg_authid "
            "WHERE rolname = ANY(%s) ORDER BY rolname",
            (["cs_app", "cs_migrator", "cs_operator", "cs_scheduler", "cs_support"],),
        ).fetchall()
    assert [flag for _, flag in stored] == [True] * 5

    async def connect() -> object:
        async with sessions(database, "cs_migrator") as pool, pool() as session:
            return await session.scalar(text("SELECT session_user"))

    assert asyncio.run(connect()) == "cs_migrator"


def test_scheduler_operator_and_support_hold_no_writes(database: Database) -> None:
    query = """
        SELECT grantee, table_schema || '.' || table_name, privilege_type
          FROM information_schema.role_table_grants
         WHERE grantee IN ('cs_scheduler', 'cs_operator')
            OR (grantee = 'cs_support' AND privilege_type <> 'SELECT')"""
    with database.admin() as admin:
        assert admin.execute(query).fetchall() == []


def test_the_application_cannot_create_in_any_schema(database: Database) -> None:
    with database.admin() as admin:
        rows = admin.execute(
            "SELECT nspname FROM pg_namespace WHERE nspname = ANY(%s) "
            "AND (has_schema_privilege('cs_app', oid, 'CREATE') "
            "OR has_schema_privilege('cs_support', oid, 'CREATE'))",
            (list(OUR_SCHEMAS),),
        ).fetchall()
    assert rows == []


def test_the_application_is_refused_what_07_forbids(database: Database) -> None:
    async def outcome(statement: str) -> str | None:
        try:
            async with (
                sessions(database) as pool,
                open_transaction(pool, workspace_id=uuid7(), user_id=uuid7()) as session,
            ):
                await session.execute(text(statement), {"id": uuid7()})
        except DBAPIError as error:
            return sqlstate(error)
        return "accepted"

    results = {statement: asyncio.run(outcome(statement)) for statement in FORBIDDEN_FOR_APP}
    assert {statement: state for statement, state in results.items() if state != "42501"} == {}


# Roles and grants: cs_app is no superuser and cannot bypass row-level security or do what 07 §4 forbids.
