from collections.abc import Mapping
from dataclasses import dataclass
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.jobs.context import JobContext
from cellscribe.core.jobs.decisions import read_comment
from cellscribe.modules.ai.notes import labels, store

OUTCOMES = {"approved": "approved", "rejected": "rejected", "expired": "expired"}


@dataclass(frozen=True)
class DecisionCheck:
    ok: bool
    reason: str | None = None


async def check_decision(session: AsyncSession, note_id: UUID, content_hash: str) -> DecisionCheck:
    note = await store.get_note(session, note_id)
    if note is None:
        return DecisionCheck(False, "not_found")
    if note.state != "waiting":
        return DecisionCheck(False, "not_waiting")
    version = await store.latest_version(session, note_id)
    if version is None or version.content_hash != content_hash:
        return DecisionCheck(False, "content_changed")
    found = await store.check_of(session, note_id, version.version)
    if found is not None and not found.passed:
        return DecisionCheck(False, "figure_held")
    return DecisionCheck(True)


def payload_note(payload: Mapping[str, object]) -> UUID:
    return UUID(str(payload.get("note_id") or payload.get("subject_id")))


async def apply_decision(session: AsyncSession, payload: Mapping[str, object]) -> DecisionCheck:
    note_id, outcome = payload_note(payload), str(payload.get("outcome"))
    note = await store.get_note(session, note_id, lock=True)
    if note is None or note.state != "waiting" or outcome not in OUTCOMES:
        return DecisionCheck(False, "not_waiting")
    detail = {"approval_id": payload.get("approval_id"), "outcome": outcome}
    if outcome == "approved":
        check = await check_decision(session, note_id, str(payload.get("content_hash")))
        if not check.ok:
            await store.audit(session, "note.decision_refused", note_id, {**detail, "reason": check.reason})
            return check
        version = await store.latest_version(session, note_id)
        await store.bump(session, note_id, "approved", version.version if version else None)
    else:
        await store.bump(session, note_id, OUTCOMES[outcome])
        if outcome == "rejected":
            await write_rejection(session, note.issue_id, note_id, payload)
    action = "note.expired" if outcome == "expired" else "note.decided"
    await store.audit(session, action, note_id, {**detail, "decided_by": payload.get("decided_by")})
    return DecisionCheck(True)


async def write_rejection(
    session: AsyncSession, issue_id: UUID, note_id: UUID, payload: Mapping[str, object]
) -> None:
    by = payload.get("decided_by")
    if by is None:
        return
    approval = payload.get("approval_id")
    comment = None if approval is None else await read_comment(session, UUID(str(approval)))
    reason = None if payload.get("reason_code") is None else str(payload["reason_code"])
    await labels.write_label(
        session, issue_id, None, "rejected", reason, comment, UUID(str(by)), note_id=note_id
    )


async def note_decision(context: JobContext) -> None:
    async with context.transaction() as session:
        await apply_decision(session, context.payload)


# Decisions on a note: the check for P61 and P167, and the handler that applies approve, reject or expiry.
