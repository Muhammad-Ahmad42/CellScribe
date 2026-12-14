from typing import Annotated, Literal
from uuid import UUID

from fastapi import APIRouter, Depends, Path, Query, Response

from cellscribe.core.access.workspace import WorkspaceContext, require
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.etags import IfMatch, etag, if_match
from cellscribe.modules.ai import service
from cellscribe.modules.ai.schemas import Note, NotePage, NoteUpdate

router = APIRouter(prefix="/v1/workspaces/{ws}", tags=["notes"])
Reader = Annotated[WorkspaceContext, Depends(require(Capability.NOTES_READ))]
Editor = Annotated[WorkspaceContext, Depends(require(Capability.NOTES_EDIT))]
NoteId = Annotated[UUID, Path(alias="noteId", description="The note's ID.")]
State = Literal["waiting", "approved", "rejected", "expired", "none"]


@router.get(
    "/notes/{noteId}",
    operation_id="getNote",
    response_model=Note,
    summary="Get an issue's note",
    description="The note with its checked text, suggested actions and allowed actions. Needs notes.read.",
)
async def get_note(context: Reader, note_id: NoteId, response: Response) -> Note:
    found = await service.get_note(context, note_id)
    response.headers["ETag"] = etag(found.version)
    return found


@router.patch(
    "/notes/{noteId}",
    operation_id="updateNote",
    response_model=Note,
    summary="Edit a note's text or tick its actions",
    description=(
        "New text runs the number check again and writes a new version. A decided or replaced note "
        "answers 409. If-Match is required. Needs notes.edit."
    ),
)
async def update_note(
    context: Editor,
    note_id: NoteId,
    change: NoteUpdate,
    response: Response,
    expected: Annotated[IfMatch, Depends(if_match)],
) -> Note:
    found = await service.update_note(context, note_id, change, expected)
    response.headers["ETag"] = etag(found.version)
    return found


@router.get(
    "/notes",
    operation_id="listNotes",
    response_model=NotePage,
    summary="List a run's notes by state",
    description="Oldest first, with a cursor. Needs notes.read.",
)
async def list_notes(
    context: Reader,
    run_id: Annotated[UUID, Query(description="The run whose notes to list.")],
    state: Annotated[State | None, Query(description="One note state; left out for all.")] = None,
    limit: Annotated[int, Query(ge=1, le=200, description="How many items a page holds.")] = 50,
    cursor: Annotated[str | None, Query(min_length=1, description="The next_cursor before.")] = None,
) -> NotePage:
    return await service.list_notes(context, run_id, state, cursor, limit)


# The notes routes: getNote, updateNote with If-Match, and listNotes.
