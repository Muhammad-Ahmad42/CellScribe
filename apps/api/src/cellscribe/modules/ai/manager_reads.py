from collections.abc import Sequence
from uuid import UUID

from sqlalchemy import bindparam, text
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.types import Uuid

WAITING = text(
    "SELECT issue_id FROM ai.note WHERE workspace_id = core.current_workspace() "
    "AND state = 'waiting' AND issue_id = ANY(:ids)"
).bindparams(bindparam("ids", type_=ARRAY(Uuid())))


async def issues_with_waiting_note(session: AsyncSession, issue_ids: Sequence[UUID]) -> frozenset[UUID]:
    if not issue_ids:
        return frozenset()
    return frozenset((await session.scalars(WAITING, {"ids": list(issue_ids)})).all())


# The manager pages' read of ai: which of the given issues have a note waiting for review.
