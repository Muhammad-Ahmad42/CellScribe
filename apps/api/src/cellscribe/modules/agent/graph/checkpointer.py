from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager
from typing import Any, cast
from uuid import UUID

from langgraph.checkpoint.postgres.aio import AsyncPostgresSaver
from langgraph.checkpoint.serde.jsonplus import JsonPlusSerializer
from psycopg import AsyncCursor
from psycopg.rows import DictRow, dict_row
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from cellscribe.core.tenancy import open_transaction

SEARCH_PATH = text("SET LOCAL search_path TO agent, public")


class TenantSaver(AsyncPostgresSaver):
    def __init__(self, sessions: async_sessionmaker[AsyncSession], workspace_id: UUID) -> None:
        super().__init__(cast(Any, None), serde=JsonPlusSerializer(allowed_msgpack_modules=None))
        self.sessions = sessions
        self.workspace_id = workspace_id

    @asynccontextmanager
    async def _cursor(self, *, pipeline: bool = False) -> AsyncGenerator[AsyncCursor[DictRow], None]:
        async with open_transaction(self.sessions, workspace_id=self.workspace_id, user_id=None) as session:
            await session.execute(SEARCH_PATH)
            raw = await (await session.connection()).get_raw_connection()
            connection = cast(Any, raw.driver_connection)
            async with connection.cursor(binary=True, row_factory=dict_row) as cursor:
                yield cursor


# The Postgres saver: one short transaction per operation under the run's workspace.
