from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

NAMES = text("SELECT user_id, display_name FROM core.member_names()")
UNKNOWN_PERSON = UUID(int=0)
UNKNOWN_NAME = "Former member"


class PersonRef(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")

    id: UUID
    name: str = Field(min_length=1)


async def member_names(session: AsyncSession) -> dict[UUID, str]:
    return {row.user_id: row.display_name for row in (await session.execute(NAMES)).all()}


def person_of(names: dict[UUID, str], user_id: UUID | None) -> PersonRef:
    if user_id is None or user_id not in names:
        return PersonRef(id=user_id or UNKNOWN_PERSON, name=UNKNOWN_NAME)
    return PersonRef(id=user_id, name=names[user_id] or UNKNOWN_NAME)


def person_named(user_id: object, name: object) -> PersonRef | None:
    if not isinstance(user_id, UUID):
        return None
    return PersonRef(id=user_id, name=name if isinstance(name, str) and name else UNKNOWN_NAME)


# One person reference for intake: the member-name lookup and the "Former member" fallback.
