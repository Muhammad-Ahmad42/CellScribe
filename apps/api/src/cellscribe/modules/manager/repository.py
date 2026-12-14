from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

NAME = text("SELECT name FROM core.workspace WHERE id = core.current_workspace()")


async def workspace_name(session: AsyncSession) -> str:
    found = await session.scalar(NAME)
    return str(found) if found else "Workspace"


# The manager module's one database read of its own: the workspace's name, from the shared core schema.
