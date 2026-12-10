import asyncio
from uuid import UUID

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text

from cellscribe.core.db.engine import create_database_engine
from cellscribe.core.db.login_check import UnsafeLoginError, login_problems, refuse_unsafe_login
from cellscribe.core.ids import uuid7
from cellscribe.tests.integration.access_app import SESSION_SET, access_app, login
from cellscribe.tests.integration.harness import SUPERUSER, Database
from cellscribe.tests.tokens import rsa_key

pytestmark = pytest.mark.integration


def test_a_session_level_setting_does_not_reach_the_next_checkout(database: Database) -> None:
    leaked = uuid7()

    async def scenario() -> tuple[UUID | None, UUID | None]:
        engine = create_database_engine(login(database), pool_size=1, max_overflow=0)
        try:
            async with engine.connect() as connection:
                await connection.execute(SESSION_SET, {"user": str(leaked)})
                await connection.commit()
                inside = await connection.scalar(text("SELECT core.current_user_id()"))
            async with engine.connect() as connection:
                pid = await connection.scalar(text("SELECT pg_backend_pid()"))
                after = await connection.scalar(text("SELECT core.current_user_id()"))
            async with engine.connect() as connection:
                assert await connection.scalar(text("SELECT pg_backend_pid()")) == pid
            return inside, after
        finally:
            await engine.dispose()

    assert asyncio.run(scenario()) == (leaked, None)


def test_the_application_login_is_accepted(database: Database) -> None:
    async def scenario() -> list[str]:
        engine = create_database_engine(login(database), pool_size=1, max_overflow=0)
        try:
            return await login_problems(engine)
        finally:
            await engine.dispose()

    assert asyncio.run(scenario()) == []


def test_a_superuser_login_is_refused_at_start_up(database: Database) -> None:
    async def scenario() -> None:
        engine = create_database_engine(login(database, SUPERUSER), pool_size=1, max_overflow=0)
        try:
            await refuse_unsafe_login(engine)
        finally:
            await engine.dispose()

    with pytest.raises(UnsafeLoginError, match="is a superuser and has BYPASSRLS"):
        asyncio.run(scenario())
    app = access_app(database, rsa_key(), SUPERUSER)
    with pytest.raises(UnsafeLoginError), TestClient(app):
        pass


def test_the_migration_login_is_refused_as_a_member_of_the_owner(database: Database) -> None:
    async def scenario() -> list[str]:
        engine = create_database_engine(login(database, "cs_migrator"), pool_size=1, max_overflow=0)
        try:
            return await login_problems(engine)
        finally:
            await engine.dispose()

    assert "is a member of cs_owner" in asyncio.run(scenario())


# B100 against PostgreSQL: the pool reset clears session-level settings; privileged logins stop the start.
