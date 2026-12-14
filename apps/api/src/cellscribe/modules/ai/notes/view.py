from typing import Any, Literal, cast
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.problems import NOT_FOUND, ProblemError
from cellscribe.modules.ai.facts.service import read_packet
from cellscribe.modules.ai.notes import lookups, store
from cellscribe.modules.ai.notes.approvals import approvals_of
from cellscribe.modules.ai.notes.rules import allowed_and_withheld, with_approval
from cellscribe.modules.ai.schemas import (
    AllowedAction,
    Author,
    Fallback,
    FallbackFact,
    FigureBody,
    FigureSegment,
    Mismatch,
    Note,
    NoteState,
    NumberCheck,
    SuggestedAction,
    TextSegment,
)
from cellscribe.modules.ai.types import Packet
from cellscribe.modules.analysis import service as analysis

NoneReason = Literal["not_enough_data", "minor"]
MODEL_AUTHOR = Author(kind="model", name="CellScribe", user_id=None)
NOT_ASSIGNED = "Not assigned"


def segments_of(body: dict[str, Any], ids: dict[str, str]) -> list[TextSegment | FigureSegment]:
    shown: list[TextSegment | FigureSegment] = []
    for each in body.get("segments", []):
        if "text" in each:
            shown.append(TextSegment(text=each["text"]))
        elif each["figure"]["fact_key"] in ids:
            figure = each["figure"]
            shown.append(
                FigureSegment(
                    figure=FigureBody(text=figure["text"], fact_id=ids[figure["fact_key"]], check="match")
                )
            )
    return shown


def fallback_of(body: dict[str, Any], packet: Packet | None, ids: dict[str, str]) -> Fallback | None:
    plain = body.get("fallback")
    if plain is None or packet is None:
        return None
    facts = []
    for fact in packet.facts:
        if fact.key not in ids:
            continue
        label = " ".join(each for each in (fact.key, fact.scope, fact.period) if each)
        facts.append(
            FallbackFact(
                label=label, value=float(fact.value), unit=fact.unit or "count", fact_id=ids[fact.key]
            )
        )
    return Fallback(sentence=plain["sentence"], facts=facts) if facts else None


def author_of(version: store.VersionRow) -> Author:
    if version.written_kind != "person" or version.written_by is None:
        return MODEL_AUTHOR
    return Author(kind="person", name=version.author_name or "A teammate", user_id=version.written_by)


def suggested(rows: list[lookups.ActionRow], ticked: set[UUID], can_tick: bool) -> list[SuggestedAction]:
    reason = None if can_tick else "This note is not open for changes."
    return [
        SuggestedAction(
            id=each.id,
            title=each.title,
            owner=each.owner or NOT_ASSIGNED,
            reference=each.reference,
            selected=each.id in ticked,
            allowed=can_tick,
            reason=reason,
        )
        for each in rows
    ]


async def empty_note(note: store.NoteRow) -> Note:
    return Note(
        id=note.id,
        issue_id=note.issue_id,
        version=note.version,
        state="none",
        none_reason=cast(NoneReason | None, note.none_reason),
        body=[],
        written_by=MODEL_AUTHOR,
        written_at=note.created_at,
        number_check=NumberCheck(matched=0, total=0, mismatches=[]),
        data_used=[],
        not_checked=[],
        fallback=None,
        actions=[],
        allowed_actions=[],
        withheld_actions=[],
    )


def check_of(found: store.CheckRow | None) -> NumberCheck:
    if found is None:
        return NumberCheck(matched=0, total=0, mismatches=[])
    return NumberCheck(
        matched=found.matched, total=found.total, mismatches=[Mismatch(**each) for each in found.mismatches]
    )


async def note_view(session: AsyncSession, context: WorkspaceContext, note_id: UUID) -> Note:
    note = await store.get_note(session, note_id)
    if note is None:
        raise ProblemError(NOT_FOUND)
    version = await store.latest_version(session, note_id)
    if version is None or note.facts_packet_id is None:
        return await empty_note(note)
    packet = await read_packet(session, note.facts_packet_id)
    ids = await lookups.fact_ids(session, note.facts_packet_id)
    line = (await analysis.issue_lines(session, [note.issue_id])).get(note.issue_id)
    superseded = line is not None and line.superseded
    found = await store.check_of(session, note_id, version.version)
    held = found is not None and not found.passed
    allowed, withheld = allowed_and_withheld(note.state, held, superseded, context.capabilities)
    approval = (await approvals_of(session, context, [note_id])).get(note_id)
    if approval is not None and note.state == "waiting" and not superseded:
        allowed, withheld = with_approval(allowed, withheld, approval)
    library = await lookups.current_actions(session, () if line is None else line.cause_codes)
    ticked = {UUID(str(each["id"])) for each in version.actions}
    fallback = fallback_of(version.body, packet, ids)
    can_tick = "select_actions" in allowed
    return Note(
        id=note.id,
        issue_id=note.issue_id,
        version=note.version,
        state=cast(NoteState, note.state),
        none_reason=None,
        body=[] if fallback else segments_of(version.body, ids),
        written_by=author_of(version),
        written_at=version.created_at,
        number_check=check_of(found),
        data_used=list(packet.data_used) if packet else [],
        not_checked=list(packet.not_checked) if packet else [],
        fallback=fallback,
        approval=approval,
        actions=suggested(library, ticked, can_tick),
        allowed_actions=cast(list[AllowedAction], allowed),
        withheld_actions=withheld,
    )


# Assembles getNote's answer: checked text, author, number check, actions and what the caller may do.
