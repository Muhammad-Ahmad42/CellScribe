import re
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

OPERATOR_NAME = re.compile(r"^[a-z][a-z0-9._-]{0,62}$")
_SET_OPERATOR = text("SELECT set_config('cellscribe.operator', :name, true)")


@asynccontextmanager
async def operator_transaction(
    sessions: async_sessionmaker[AsyncSession], operator: str
) -> AsyncIterator[AsyncSession]:
    if not OPERATOR_NAME.fullmatch(operator):
        raise ValueError("an operator name is lower-case letters, digits, dot, dash or underscore")
    async with sessions() as session, session.begin():
        await session.execute(_SET_OPERATOR, {"name": operator})
        yield session


# The operator path: names the operator for one transaction; only a cs_operator session's name is recorded.
