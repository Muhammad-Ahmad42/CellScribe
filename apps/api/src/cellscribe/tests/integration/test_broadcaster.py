import asyncio
from uuid import UUID

import pytest
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from cellscribe.core.events.outbox import OutboxEvent, append_event
from cellscribe.core.events.registry import EventType
from cellscribe.core.events.subscription import Subscription
from cellscribe.core.ids import uuid7
from cellscribe.core.tenancy import open_transaction
from cellscribe.tests.integration import seed
from cellscribe.tests.integration.event_tools import append, broadcasting
from cellscribe.tests.integration.harness import Database, sessions
from cellscribe.tests.integration.job_tools import new_workspace

pytestmark = pytest.mark.integration

RAW_INSERT = (
    "INSERT INTO core.event_outbox (workspace_id, type, resource_type, resource_id) "
    "VALUES (%s, 'job.progress', 'job', %s) RETURNING xact_id::text"
)


async def received(subscription: Subscription, seconds: float = 3.0) -> str | None:
    row = await subscription.next(seconds)
    return None if row is None else row.resource_id


def test_an_event_arrives_after_commit_never_before_and_a_rollback_sends_nothing(database: Database) -> None:
    workspace = new_workspace(database)

    async def scenario() -> None:
        async with broadcasting(database) as broadcaster, sessions(database) as pool:
            subscription = await broadcaster.subscribe(workspace, uuid7())
            with pytest.raises(RuntimeError, match="undo"):
                await _rolled_back(pool, workspace)
            async with open_transaction(pool, workspace_id=workspace, user_id=None) as session:
                await append_event(session, OutboxEvent(EventType.JOB_PROGRESS, "job", "kept"))
                await asyncio.sleep(0.8)
                assert await received(subscription, 0.1) is None
            assert await received(subscription) == "kept"
            assert await received(subscription, 0.6) is None

    asyncio.run(scenario())


def test_a_late_commit_with_a_lower_transaction_id_is_not_skipped(database: Database) -> None:
    workspace = new_workspace(database)

    async def scenario() -> None:
        async with broadcasting(database) as broadcaster:
            subscription = await broadcaster.subscribe(workspace, uuid7())
            with database.admin() as slow, database.admin() as quick:
                slow.execute("BEGIN")
                late = slow.execute(RAW_INSERT, (workspace, "late")).fetchone()
                quick.execute("BEGIN")
                early = quick.execute(RAW_INSERT, (workspace, "early")).fetchone()
                quick.execute("COMMIT")
                assert int(str(late[0] if late else 0)) < int(str(early[0] if early else 0))
                await asyncio.sleep(0.8)
                assert await received(subscription, 0.1) is None
                slow.execute("COMMIT")
            assert [await received(subscription), await received(subscription)] == ["late", "early"]

    asyncio.run(scenario())


def test_events_stay_in_their_workspace_and_user_events_reach_only_their_user(database: Database) -> None:
    home, elsewhere = new_workspace(database), new_workspace(database)
    one, two = _people(database, home)

    async def scenario() -> None:
        async with broadcasting(database) as broadcaster:
            first = await broadcaster.subscribe(home, one)
            second = await broadcaster.subscribe(home, two)
            await append(database, elsewhere, "foreign")
            await append(database, home, "for-one", user=one, kind="notification")
            await append(database, home, "shared")
            assert [await received(first), await received(first)] == ["for-one", "shared"]
            assert await received(second) == "shared"
            assert await received(second, 0.5) is None

    asyncio.run(scenario())


def test_a_slow_subscriber_is_dropped_without_holding_up_the_others(database: Database) -> None:
    workspace = new_workspace(database)

    async def scenario() -> None:
        async with broadcasting(database) as broadcaster:
            slow = await broadcaster.subscribe(workspace, uuid7())
            quick = await broadcaster.subscribe(workspace, uuid7())
            seen: list[str] = []
            for number in range(8):
                await append(database, workspace, f"e{number}")
                found = await received(quick)
                assert found is not None
                seen.append(found)
            assert seen == [f"e{number}" for number in range(8)]
            assert slow.ended == "dropped"
            assert quick.ended is None

    asyncio.run(scenario())


async def _rolled_back(pool: async_sessionmaker[AsyncSession], workspace: UUID) -> None:
    async with open_transaction(pool, workspace_id=workspace, user_id=None) as session:
        await append_event(session, OutboxEvent(EventType.JOB_PROGRESS, "job", "undone"))
        raise RuntimeError("undo")


def _people(database: Database, workspace: UUID) -> tuple[UUID, UUID]:
    with database.admin() as admin:
        one, two = seed.user(admin), seed.user(admin)
        seed.member(admin, workspace, one)
        seed.member(admin, workspace, two)
    return one, two


# The broadcaster on PostgreSQL: after commit only, the xmin rule, isolation, per-user events, slow readers.
