from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

_SET_CONTEXT = text(
    "SELECT set_config('app.workspace_id', :workspace, true), set_config('app.user_id', :user, true)"
)
_CURRENT_WORKSPACE = text("SELECT core.current_workspace()")
_CURRENT_USER = text("SELECT core.current_user_id()")


def _setting(value: UUID | None) -> str:
    if value is None:
        return ""
    if not isinstance(value, UUID):
        raise TypeError("tenancy settings take parsed UUIDs only")
    return str(value)


@asynccontextmanager
async def open_transaction(
    sessions: async_sessionmaker[AsyncSession],
    *,
    workspace_id: UUID | None,
    user_id: UUID | None,
) -> AsyncIterator[AsyncSession]:
    values = {"workspace": _setting(workspace_id), "user": _setting(user_id)}
    async with sessions() as session, session.begin():
        await session.execute(_SET_CONTEXT, values)
        yield session


async def current_workspace(session: AsyncSession) -> UUID | None:
    result = await session.scalar(_CURRENT_WORKSPACE)
    return result if isinstance(result, UUID) else None


async def current_user_id(session: AsyncSession) -> UUID | None:
    result = await session.scalar(_CURRENT_USER)
    return result if isinstance(result, UUID) else None


# Opens every tenant transaction: the only code that sets app.workspace_id and app.user_id, once each.
