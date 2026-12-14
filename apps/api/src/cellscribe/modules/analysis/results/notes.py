import importlib
from collections.abc import Awaitable, Callable
from uuid import UUID

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.composed_parts import Part, compose_part
from cellscribe.modules.analysis.results.schemas import NoteBrief

NoteReader = Callable[[list[UUID]], Awaitable[dict[UUID, NoteBrief]]]
NOTE_READER: NoteReader | None = None


async def ai_briefs(context: WorkspaceContext, issue_ids: list[UUID]) -> dict[UUID, NoteBrief]:
    ai = importlib.import_module("cellscribe.modules.ai.service")
    async with context.transaction() as session:
        found = await ai.note_parts(session, issue_ids, context)
    return {
        key: NoteBrief(
            state=each.state,
            none_reason=each.none_reason,
            approver_name=each.approver_name,
            waiting_for_you=each.waiting_for_you,
            figure_held=each.figure_held,
        )
        for key, each in found.items()
    }


async def note_part(
    context: WorkspaceContext, issue_ids: list[UUID], trace_id: str
) -> Part[dict[UUID, NoteBrief]]:
    reader = NOTE_READER
    if reader is not None:
        return await compose_part("notes", lambda: reader(issue_ids), trace_id)
    return await compose_part("notes", lambda: ai_briefs(context, issue_ids), trace_id)


# The note part of an issue list: read from ai's published parts within 2 s, or unavailable.
