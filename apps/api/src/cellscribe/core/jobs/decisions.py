from collections.abc import Awaitable, Callable
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

CommentReader = Callable[[AsyncSession, UUID], Awaitable[str | None]]
DECISION_KINDS: dict[str, str] = {}

COMMENT_LIMIT = 500


def register_decision(subject_type: str, kind: str) -> None:
    known = DECISION_KINDS.get(subject_type)
    if known is not None and known != kind:
        raise ValueError(f"{subject_type} already decides through {known}")
    DECISION_KINDS[subject_type] = kind


def decision_kind(subject_type: str) -> str | None:
    return DECISION_KINDS.get(subject_type)


class CommentSlot:
    reader: CommentReader | None = None


COMMENTS = CommentSlot()


def set_comment_reader(reader: CommentReader) -> None:
    COMMENTS.reader = reader


async def read_comment(session: AsyncSession, approval_id: UUID) -> str | None:
    reader = COMMENTS.reader
    if reader is None:
        return None
    found = await reader(session, approval_id)
    return None if found is None else found[:COMMENT_LIMIT]


# The decision registry: which job kind decides each approval subject, and the reader of a decision's comment.
