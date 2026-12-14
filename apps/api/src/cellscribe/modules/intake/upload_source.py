from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.ids import uuid7

UPLOAD_SOURCE_NAME = "Uploads"
FIND = text("SELECT id FROM intake.source WHERE workspace_id = core.current_workspace() AND kind = 'upload'")
CREATE = text(
    "INSERT INTO intake.source (id, workspace_id, kind, name) "
    "VALUES (:id, core.current_workspace(), 'upload', :name) "
    "ON CONFLICT (workspace_id) WHERE kind = 'upload' DO NOTHING"
)


async def ensure_upload_source(session: AsyncSession) -> UUID:
    found = await session.scalar(FIND)
    if isinstance(found, UUID):
        return found
    await session.execute(CREATE, {"id": uuid7(), "name": UPLOAD_SOURCE_NAME})
    created = await session.scalar(FIND)
    if not isinstance(created, UUID):
        raise LookupError("the workspace has no upload source")
    return created


# The current workspace's one upload source, created on first use, which every uploaded file names.
