from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.intake.service import other_loads_checking


async def checking_elsewhere(session: AsyncSession, load_id: UUID) -> bool:
    return await other_loads_checking(session, load_id)


# Whether another load of the workspace is still being checked, through intake's service.
