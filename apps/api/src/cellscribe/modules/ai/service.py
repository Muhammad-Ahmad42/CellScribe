from uuid import UUID

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.etags import IfMatch
from cellscribe.core.problems import NOT_FOUND, ProblemError
from cellscribe.modules.ai.calls.runtime import MODEL_SERVICE, LazyRuntime
from cellscribe.modules.ai.calls.service import metered_call, spend_meter
from cellscribe.modules.ai.calls.types import (
    BudgetHeldError,
    BudgetStoppedError,
    CallRequest,
    CallResult,
    SpendMeter,
)
from cellscribe.modules.ai.checker import (
    RESPONSE_JSON_SCHEMA,
    OutputRefusedError,
    accept_output,
    build_fallback,
    check_text,
    parse_response,
    render_segments,
)
from cellscribe.modules.ai.facts.service import issue_packet, read_packet, store_packet
from cellscribe.modules.ai.manager_reads import issues_with_waiting_note
from cellscribe.modules.ai.notes import edit, listing
from cellscribe.modules.ai.notes.approval_subject import NoteSubject
from cellscribe.modules.ai.notes.decision import DecisionCheck, apply_decision, check_decision
from cellscribe.modules.ai.notes.labels import CauseLabelRow, latest_cause_labels, write_label
from cellscribe.modules.ai.notes.parts import (
    NotePart,
    RunNoteCounts,
    note_parts,
    run_has_notes,
    run_note_counts,
)
from cellscribe.modules.ai.notes.view import note_view
from cellscribe.modules.ai.schemas import Note, NotePage, NoteUpdate
from cellscribe.modules.ai.types import CheckResult, Fact, Packet, Segment
from cellscribe.modules.workflow.service import register_subject

register_subject("note", NoteSubject(), "note_decision")


async def get_note(context: WorkspaceContext, note_id: UUID) -> Note:
    async with context.transaction() as session:
        found = await note_view(session, context, note_id)
    if found is None:
        raise ProblemError(NOT_FOUND)
    return found


async def update_note(
    context: WorkspaceContext, note_id: UUID, change: NoteUpdate, expected: IfMatch
) -> Note:
    return await edit.update_note(context, note_id, change, expected)


async def list_notes(
    context: WorkspaceContext, run_id: UUID, state: str | None, cursor: str | None, limit: int
) -> NotePage:
    return await listing.list_notes(context, run_id, state, cursor, limit)


__all__ = [
    "MODEL_SERVICE",
    "RESPONSE_JSON_SCHEMA",
    "BudgetHeldError",
    "BudgetStoppedError",
    "CallRequest",
    "CallResult",
    "CauseLabelRow",
    "CheckResult",
    "DecisionCheck",
    "Fact",
    "LazyRuntime",
    "NotePart",
    "OutputRefusedError",
    "Packet",
    "RunNoteCounts",
    "Segment",
    "SpendMeter",
    "accept_output",
    "apply_decision",
    "build_fallback",
    "check_decision",
    "check_text",
    "get_note",
    "issue_packet",
    "issues_with_waiting_note",
    "latest_cause_labels",
    "list_notes",
    "metered_call",
    "note_parts",
    "parse_response",
    "read_packet",
    "render_segments",
    "run_has_notes",
    "run_note_counts",
    "spend_meter",
    "store_packet",
    "update_note",
    "write_label",
]


# ai's published surface: notes, the metered call, the checker, packets, decisions and labels.
