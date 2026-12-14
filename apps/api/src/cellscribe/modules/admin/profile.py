from uuid import UUID

from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from cellscribe.core.etags import IfMatch, etag, require_match
from cellscribe.core.idempotency.service import Answer, RequestKey, run_once_as_person
from cellscribe.core.names import name_error, refuse_any
from cellscribe.core.problems import CONTENT_CHANGED, NOT_FOUND, ProblemError
from cellscribe.modules.admin.schemas import MeUpdate, MeUser

OWN = text(
    "SELECT u.id, u.display_name, u.email, u.locale, u.version FROM core.app_user u "
    "WHERE u.id = core.current_user_id()"
)
UPDATE_OWN = text("SELECT core.update_own_profile(:name, :version)")


async def rename(session: AsyncSession, expected: IfMatch, body: MeUpdate) -> Answer:
    row = (await session.execute(OWN)).first()
    if row is None:
        raise ProblemError(NOT_FOUND)
    require_match(expected, int(row[4]))
    name = body.display_name.strip()
    version = await session.scalar(UPDATE_OWN, {"name": name, "version": int(row[4])})
    if version is None:
        raise ProblemError(CONTENT_CHANGED)
    user = MeUser(id=row[0], display_name=name, email=str(row[2]), locale=str(row[3]))
    return Answer(200, user, {"ETag": etag(int(version))})


async def update_profile(
    sessions: async_sessionmaker[AsyncSession],
    user_id: UUID,
    asked: RequestKey,
    expected: IfMatch,
    body: MeUpdate,
) -> JSONResponse:
    refuse_any([name_error("/display_name", body.display_name)])

    async def work(session: AsyncSession) -> Answer:
        return await rename(session, expected, body)

    return await run_once_as_person(sessions, user_id, asked, work)


# updateMe: the person's own name under If-Match and a request key, through the audited definer.
