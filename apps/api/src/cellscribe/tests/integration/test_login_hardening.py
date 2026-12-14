import asyncio
import secrets
from collections.abc import Iterator
from contextlib import contextmanager

import psycopg
import pytest
from psycopg import sql
from sqlalchemy import text

from cellscribe.core.db.engine import create_database_engine
from cellscribe.core.db.login_check import login_problems
from cellscribe.tests.integration.access_app import login
from cellscribe.tests.integration.harness import DATABASE, Database

pytestmark = pytest.mark.integration

LEFTOVERS = text(
    "SELECT current_user, "
    "(SELECT count(*) FROM pg_class WHERE relpersistence = 't'), "
    "(SELECT count(*) FROM pg_locks WHERE locktype = 'advisory' AND pid = pg_backend_pid()), "
    "(SELECT count(*) FROM pg_listening_channels())"
)
SESSION_STATE = (
    "CREATE TEMP TABLE leftover (x int)",
    "SELECT pg_advisory_lock(4242)",
    "LISTEN leftover_channel",
)


@contextmanager
def granted_to_app(database: Database, create: str, *grants: str) -> Iterator[str]:
    role = f"cs_test_{secrets.token_hex(4)}"
    ident = sql.Identifier(role)
    with database.admin() as admin:
        admin.execute(sql.SQL(create).format(ident))
        for grant in grants:
            admin.execute(sql.SQL(grant).format(role=ident, db=sql.Identifier(DATABASE)))
    try:
        yield role
    finally:
        with database.admin() as admin:
            admin.execute(sql.SQL("DROP OWNED BY {}").format(ident))
            admin.execute(sql.SQL("DROP ROLE {}").format(ident))


def problems_of_app(database: Database) -> list[str]:
    async def scenario() -> list[str]:
        engine = create_database_engine(login(database), pool_size=1, max_overflow=0)
        try:
            return await login_problems(engine)
        finally:
            await engine.dispose()

    return asyncio.run(scenario())


def test_a_returned_connection_drops_role_temp_tables_locks_and_listens(database: Database) -> None:
    grants = ("GRANT {role} TO cs_app", "GRANT TEMPORARY ON DATABASE {db} TO cs_app")

    async def scenario(role: str) -> tuple[object, ...]:
        engine = create_database_engine(login(database), pool_size=1, max_overflow=0)
        try:
            async with engine.connect() as connection:
                for statement in SESSION_STATE:
                    await connection.execute(text(statement))
                await connection.execute(text(f'SET ROLE "{role}"'))
                await connection.commit()
                assert await connection.scalar(text("SELECT current_user")) == role
            async with engine.connect() as connection:
                return tuple((await connection.execute(LEFTOVERS)).one())
        finally:
            await engine.dispose()

    with granted_to_app(database, "CREATE ROLE {} NOLOGIN", *grants) as role:
        try:
            assert asyncio.run(scenario(role)) == ("cs_app", 0, 0, 0)
        finally:
            with database.admin() as admin:
                admin.execute(
                    sql.SQL("REVOKE TEMPORARY ON DATABASE {} FROM cs_app").format(sql.Identifier(DATABASE))
                )


def test_a_login_in_a_bypassrls_role_is_refused(database: Database) -> None:
    with granted_to_app(database, "CREATE ROLE {} NOLOGIN BYPASSRLS", "GRANT {role} TO cs_app"):
        assert "is a member of a role with superuser or BYPASSRLS" in problems_of_app(database)
    assert problems_of_app(database) == []


def test_a_login_in_a_server_file_role_is_refused(database: Database) -> None:
    with database.admin() as admin:
        admin.execute("GRANT pg_read_server_files TO cs_app")
    try:
        assert "is a member of a server file or program role" in problems_of_app(database)
    finally:
        with database.admin() as admin:
            admin.execute("REVOKE pg_read_server_files FROM cs_app")
    assert problems_of_app(database) == []


PRIVILEGES = (
    "SELECT has_database_privilege(%(role)s, %(db)s, 'CONNECT'), "
    "has_database_privilege(%(role)s, %(db)s, 'TEMP')"
)


def test_a_login_without_its_own_grant_cannot_connect(database: Database) -> None:
    password = secrets.token_urlsafe(16)
    with granted_to_app(database, "CREATE ROLE {} LOGIN") as role:
        with database.admin() as admin:
            admin.execute(
                sql.SQL("ALTER ROLE {} PASSWORD {}").format(sql.Identifier(role), sql.Literal(password))
            )
            found = admin.execute(PRIVILEGES, {"role": role, "db": DATABASE}).fetchone()
            assert found == (False, False)
        with pytest.raises(psycopg.OperationalError, match="permission denied for database"):
            psycopg.connect(
                host=database.host, port=database.port, user=role, password=password, dbname=DATABASE
            ).close()


# L6 to L8 on PostgreSQL: the pool reset clears session state; risky memberships and PUBLIC connect refused.
