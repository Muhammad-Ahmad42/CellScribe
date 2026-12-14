from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

NAMES = text("SELECT code, name FROM analysis.cause_type WHERE workspace_id = core.current_workspace()")


async def cause_names(session: AsyncSession) -> dict[str, str]:
    return {str(row.code): str(row.name) for row in (await session.execute(NAMES)).all()}


# The workspace's cause type names by code.
