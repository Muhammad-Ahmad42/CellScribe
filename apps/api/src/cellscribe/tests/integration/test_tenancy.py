import asyncio
from uuid import UUID

import pytest
from sqlalchemy import text
from sqlalchemy.ext.asyncio import create_async_engine

from cellscribe.core.db.engine import session_factory
from cellscribe.core.ids import uuid7
from cellscribe.core.tenancy import current_user_id, current_workspace, open_transaction
from cellscribe.tests.integration import seed
from cellscribe.tests.integration.harness import Database, sessions

pytestmark = pytest.mark.integration


def test_the_settings_hold_for_the_transaction_only(database: Database) -> None:
    workspace, user = uuid7(), uuid7()

    async def scenario() -> list[UUID | None]:
        engine = create_async_engine(database.url("cs_app"), pool_size=1, max_overflow=0)
        pool = session_factory(engine)
        try:
            async with open_transaction(pool, workspace_id=workspace, user_id=user) as session:
                inside = [await current_workspace(session), await current_user_id(session)]
            async with open_transaction(pool, workspace_id=None, user_id=None) as session:
                after = [await current_workspace(session), await current_user_id(session)]
            async with pool() as session, session.begin():
                bare = [await current_workspace(session), await current_user_id(session)]
            return inside + after + bare
        finally:
            await engine.dispose()

    assert asyncio.run(scenario()) == [workspace, user, None, None, None, None]


def test_a_worker_without_a_user_sees_nothing_through_the_user_branch(database: Database) -> None:
    with database.admin() as admin:
        org = seed.organisation(admin)
        home, elsewhere = seed.workspace(admin, org), seed.workspace(admin, org)
        person = seed.user(admin)
        seed.member(admin, home, person)

    async def visible(workspace: UUID | None, user: UUID | None) -> int:
        async with (
            sessions(database) as pool,
            open_transaction(pool, workspace_id=workspace, user_id=user) as session,
        ):
            query = text("SELECT count(*) FROM core.membership WHERE user_id = :person")
            return int(await session.scalar(query, {"person": person}) or 0)

    assert asyncio.run(visible(elsewhere, None)) == 0
    assert asyncio.run(visible(None, None)) == 0
    assert asyncio.run(visible(None, person)) == 1
    assert asyncio.run(visible(home, None)) == 1


# Tenancy in a real transaction: settings set once and cleared at its end; workers match no user branch.
