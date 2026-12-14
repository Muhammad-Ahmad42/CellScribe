import asyncio
from uuid import UUID

import pytest

from cellscribe.core.tenancy import open_transaction
from cellscribe.modules.intake.sources.service import ensure_sources
from cellscribe.tests.integration.harness import Database, sessions
from cellscribe.tests.integration.job_tools import new_workspace
from cellscribe.tests.integration.sources_tools import new_space

pytestmark = pytest.mark.integration
COUNT = "SELECT kind, count(*) FROM intake.source WHERE workspace_id = %s GROUP BY kind"


async def ensure(database: Database, workspace: UUID) -> None:
    async with (
        sessions(database) as pool,
        open_transaction(pool, workspace_id=workspace, user_id=None) as session,
    ):
        await ensure_sources(session)


async def ensure_together(database: Database, workspace: UUID) -> None:
    await asyncio.gather(ensure(database, workspace), ensure(database, workspace))


def counts(database: Database, workspace: UUID) -> dict[str, int]:
    with database.admin() as admin:
        return {str(kind): int(str(total)) for kind, total in admin.execute(COUNT, (workspace,)).fetchall()}


def test_ensuring_twice_adds_nothing(database: Database) -> None:
    space = new_space(database)
    with database.admin() as admin:
        admin.execute("DELETE FROM intake.source WHERE id = %s", (space.mailbox_source,))
    asyncio.run(ensure(database, space.workspace))
    first = counts(database, space.workspace)
    asyncio.run(ensure(database, space.workspace))
    assert first == {"mailbox": 1, "upload": 1} == counts(database, space.workspace)


def test_two_concurrent_calls_leave_one_mailbox_source(database: Database) -> None:
    space = new_space(database)
    with database.admin() as admin:
        admin.execute("DELETE FROM intake.source WHERE id = %s", (space.mailbox_source,))
    asyncio.run(ensure_together(database, space.workspace))
    assert counts(database, space.workspace) == {"mailbox": 1, "upload": 1}


def test_a_workspace_with_no_mailbox_gets_only_the_upload_source(database: Database) -> None:
    workspace = new_workspace(database)
    asyncio.run(ensure(database, workspace))
    assert counts(database, workspace) == {"upload": 1}


def test_ensuring_one_workspace_never_touches_another(database: Database) -> None:
    mine, theirs = new_space(database), new_space(database)
    with database.admin() as admin:
        admin.execute("DELETE FROM intake.source WHERE id = %s", (theirs.mailbox_source,))
    asyncio.run(ensure(database, mine.workspace))
    assert counts(database, theirs.workspace) == {}


# ensure_sources for a new workspace: the upload source and each routing mailbox's source, once.
