from dataclasses import dataclass
from typing import Any
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.etags import IfMatch, require_match
from cellscribe.core.ids import uuid7
from cellscribe.core.problems import NOT_FOUND, VALIDATION, FieldError, ProblemError, ProblemType
from cellscribe.modules.ai.checker import check_text, render_fact, split_segments
from cellscribe.modules.ai.facts.service import read_packet
from cellscribe.modules.ai.notes import lookups, store, versions
from cellscribe.modules.ai.notes.names import issue_names
from cellscribe.modules.ai.notes.view import note_view
from cellscribe.modules.ai.schemas import Note, NoteUpdate
from cellscribe.modules.ai.types import CheckResult, Packet
from cellscribe.modules.analysis import service as analysis

ALREADY_DECIDED = ProblemType("/problems/approval-already-decided", "Already decided", 409)
SUPERSEDED = ProblemType("/problems/issue-superseded", "The issue was replaced", 409)


@dataclass(frozen=True)
class Change:
    body: dict[str, Any]
    actions: list[dict[str, Any]]
    check: dict[str, Any] | None
    edited: bool


DECIDED = frozenset({"approved", "rejected", "expired"})


def refuse(pointer: str, detail: str) -> ProblemError:
    return ProblemError(VALIDATION, errors=[FieldError(pointer=pointer, detail=detail)])


def mismatch_rows(result: CheckResult, packet: Packet) -> list[dict[str, Any]]:
    rows: list[dict[str, Any]] = []
    for each in result.mismatches:
        fact = packet.fact(each.fact_key) if each.fact_key else None
        rows.append({"figure": each.figure, "source_value": None if fact is None else render_fact(fact)})
    return rows


async def guard(session: AsyncSession, note: store.NoteRow | None, expected: IfMatch) -> store.NoteRow:
    if note is None:
        raise ProblemError(NOT_FOUND)
    if note.state in DECIDED:
        raise ProblemError(ALREADY_DECIDED)
    if note.state == "none" or note.facts_packet_id is None:
        raise refuse("/text", "No note was written for this issue.")
    line = (await analysis.issue_lines(session, [note.issue_id])).get(note.issue_id)
    if line is not None and line.superseded:
        raise ProblemError(SUPERSEDED)
    require_match(expected, note.version)
    return note


async def ticked_actions(session: AsyncSession, ids: list[UUID]) -> list[dict[str, Any]]:
    found = {each.id: each for each in await lookups.actions_by_id(session, ids)}
    for index, each in enumerate(ids):
        if each not in found:
            raise refuse(f"/action_ids/{index}", "is not a current library action")
    return [{"id": str(each), "version": found[each].version} for each in ids]


async def write_text(
    session: AsyncSession, note: store.NoteRow, current: store.VersionRow, text: str, by: UUID
) -> tuple[dict[str, Any], dict[str, Any]]:
    packet = await read_packet(session, note.facts_packet_id) if note.facts_packet_id else None
    if packet is None:
        raise ProblemError(NOT_FOUND)
    names = await issue_names(session, note.issue_id)
    known = packet.model_copy(update={"identifiers": (*packet.identifiers, *names.tokens())})
    result = check_text(text, known, hold=True)
    clean = result.clean_text
    held = mismatch_rows(result, packet)
    segments = split_segments(clean, known) if clean else []
    body = {"text": clean, "segments": segments, "fallback": None, "held": held}
    check = {"matched": result.matched, "total": result.total, "passed": result.ok, "mismatches": held}
    return body, check


async def update_note(
    context: WorkspaceContext, note_id: UUID, change: NoteUpdate, expected: IfMatch
) -> Note:
    if change.add_answer is not None:
        raise refuse("/add_answer", "Answers are not available yet.")
    async with context.transaction() as session:
        note = await guard(session, await store.get_note(session, note_id, lock=True), expected)
        current = await store.latest_version(session, note_id)
        if current is None:
            raise ProblemError(NOT_FOUND)
        actions, body, check = current.actions, current.body, None
        if change.action_ids is not None:
            actions = await ticked_actions(session, change.action_ids)
        else:
            body, check = await write_text(session, note, current, change.text or "", context.user_id)
        made = Change(body, actions, check, change.text is not None)
        await save(session, note, current, made, context.user_id)
        return await note_view(session, context, note_id)


async def carried_check(session: AsyncSession, note_id: UUID, version: int) -> dict[str, Any]:
    previous = await store.check_of(session, note_id, version)
    if previous is None:
        return {"matched": 0, "total": 0, "passed": True, "mismatches": []}
    return {
        "matched": previous.matched,
        "total": previous.total,
        "passed": previous.passed,
        "mismatches": previous.mismatches,
    }


async def save(
    session: AsyncSession, note: store.NoteRow, current: store.VersionRow, made: Change, user: UUID
) -> None:
    body, actions, check, edited_text = made.body, made.actions, made.check, made.edited
    number = note.version + 1
    kind, by = ("person", user) if edited_text else (current.written_kind, current.written_by)
    values = {
        "note": note.id,
        "version": number,
        "body": body,
        "hash": versions.content_hash(str(body.get("text", "")), actions),
        "kind": kind,
        "by": by,
        "actions": actions,
    }
    await store.insert_version(session, values)
    kept = check or await carried_check(session, note.id, current.version)
    attempt = await store.next_attempt(session, note.id)
    row = {"id": uuid7(), "note": note.id, "attempt": attempt, "version": number, **kept}
    await store.insert_check(session, row)
    await store.bump(session, note.id)
    detail = {"version": number, "text": edited_text, "held": len(kept["mismatches"])}
    await store.audit(session, "note.edited", note.id, detail)
    await versions.request_approval(session, note.id, number)


# updateNote: a person's edit checked again, or ticked actions, written as a new version.
