import hashlib
import json
from collections.abc import Mapping, Sequence
from dataclasses import dataclass
from typing import Any
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.ids import uuid7
from cellscribe.modules.ai.notes import store
from cellscribe.modules.ai.notes.drafting import Drafted, Try

APPROVAL_REQUEST = "approval_request"


@dataclass(frozen=True)
class Written:
    note_id: UUID
    version: int
    matched: int
    total: int
    held: int
    template: bool


def content_hash(text: str, actions: Sequence[Mapping[str, Any]]) -> str:
    pairs = sorted((str(each["id"]), int(each["version"])) for each in actions)
    body = json.dumps({"body": text, "actions": pairs}, sort_keys=True)
    return "sha256:" + hashlib.sha256(body.encode()).hexdigest()


def version_body(drafted: Drafted) -> dict[str, Any]:
    return {"text": drafted.text, "segments": drafted.segments, "fallback": drafted.fallback, "held": []}


async def request_approval(session: AsyncSession, note_id: UUID, version: int) -> None:
    key = f"{APPROVAL_REQUEST}:{note_id}:{version}"
    await store.enqueue(session, APPROVAL_REQUEST, {"note_id": str(note_id), "version": version}, key)


async def write_checks(session: AsyncSession, note_id: UUID, tries: Sequence[Try], kept: int) -> None:
    for each in tries:
        values = {
            "id": uuid7(),
            "note": note_id,
            "attempt": each.attempt,
            "matched": each.matched,
            "total": each.total,
            "passed": each.passed,
            "mismatches": each.mismatches,
            "version": 1 if each.attempt == kept else None,
        }
        await store.insert_check(session, values)


async def write_note(
    session: AsyncSession, issue_id: UUID, run_id: UUID, packet_id: UUID, drafted: Drafted
) -> Written:
    note_id = uuid7()
    base = {"id": note_id, "issue": issue_id, "packet": packet_id, "none_reason": None, "state": "waiting"}
    await store.insert_note(session, {**base, "run": run_id})
    hashed = content_hash(drafted.text, [])
    version = {
        "note": note_id,
        "version": 1,
        "body": version_body(drafted),
        "hash": hashed,
        "kind": drafted.kind,
        "by": None,
        "actions": [],
    }
    await store.insert_version(session, version)
    await write_checks(session, note_id, drafted.tries, drafted.tries[-1].attempt)
    kept = drafted.tries[-1]
    detail = {"issue_id": issue_id, "kind": drafted.kind, "attempts": len(drafted.tries), "hash": hashed}
    await request_approval(session, note_id, 1)
    await store.audit(session, "note.written", note_id, detail)
    return Written(note_id, 1, kept.matched, kept.total, 0, drafted.kind == "fallback")


async def write_none(session: AsyncSession, issue_id: UUID, run_id: UUID, reason: str) -> None:
    note_id = uuid7()
    values = {"id": note_id, "issue": issue_id, "packet": None, "none_reason": reason, "state": "none"}
    await store.insert_note(session, {**values, "run": run_id})
    await store.audit(session, "note.written", note_id, {"issue_id": issue_id, "none_reason": reason})


# Writing a note in one short transaction: note, first version, checks, audit event and approval job.
