import asyncio
import logging
from contextlib import AbstractAsyncContextManager
from typing import cast

import pytest
from sqlalchemy.exc import TimeoutError as PoolTimeoutError
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from cellscribe.core.events.broadcaster import Broadcaster
from cellscribe.core.events.listener import EventsRuntime, listen_conninfo
from cellscribe.core.ids import uuid7
from cellscribe.tests.integration.event_tools import FAST, append
from cellscribe.tests.integration.harness import Database, sessions
from cellscribe.tests.integration.job_tools import new_workspace

pytestmark = pytest.mark.integration


class FlakySessions:
    def __init__(self, inner: async_sessionmaker[AsyncSession]) -> None:
        self.inner = inner
        self.armed = False

    def __call__(self) -> AbstractAsyncContextManager[AsyncSession]:
        if self.armed:
            self.armed = False
            raise PoolTimeoutError("the pool is exhausted")
        return self.inner()


def test_the_reader_carries_on_after_an_error_that_is_not_from_the_database(
    database: Database, caplog: pytest.LogCaptureFixture
) -> None:
    workspace = new_workspace(database)

    async def scenario() -> None:
        async with sessions(database) as pool:
            flaky = FlakySessions(pool)
            broadcaster = Broadcaster(cast(async_sessionmaker[AsyncSession], flaky), FAST)
            events = EventsRuntime(broadcaster, listen_conninfo(database.url("cs_app")))
            events.start()
            try:
                subscription = await broadcaster.subscribe(workspace, uuid7())
                flaky.armed = True
                await append(database, workspace, "after-the-failure")
                row = await subscription.next(5.0)
                assert row is not None
                assert row.resource_id == "after-the-failure"
                assert not flaky.armed
                assert events.alive
            finally:
                await events.stop()

    caplog.set_level(logging.INFO, logger="cellscribe")
    asyncio.run(scenario())
    assert any("TimeoutError" in record.getMessage() for record in caplog.records)
    assert not any("exhausted" in record.getMessage() for record in caplog.records)


# L1: the event reader survives a non-database error and the reader keeps its supervised task alive.
