from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.modules.admin.library.schemas import PersonRef

NAMES = text("SELECT user_id, display_name FROM core.member_names()")
UNKNOWN_PERSON = UUID(int=0)
UNKNOWN_NAME = "Former member"


async def member_names(session: AsyncSession) -> dict[UUID, str]:
    return {row.user_id: row.display_name for row in (await session.execute(NAMES)).all()}


def person_of(names: dict[UUID, str], user_id: UUID | None) -> PersonRef:
    if user_id is None or user_id not in names:
        return PersonRef(id=user_id or UNKNOWN_PERSON, name=UNKNOWN_NAME)
    return PersonRef(id=user_id, name=names[user_id] or UNKNOWN_NAME)


# Names for J13: the member-name lookup and the "Former member" fallback.
