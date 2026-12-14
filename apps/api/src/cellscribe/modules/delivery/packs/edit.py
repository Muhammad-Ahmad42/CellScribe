from collections.abc import Mapping
from datetime import UTC, datetime
from typing import Any
from uuid import UUID

from fastapi.responses import JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext
from cellscribe.core.etags import IfMatch, etag, require_match
from cellscribe.core.idempotency.service import Answer, RequestKey, run_once
from cellscribe.core.problems import FORBIDDEN, NOT_FOUND, VALIDATION, FieldError, ProblemError
from cellscribe.modules.delivery import repository, shared
from cellscribe.modules.delivery.packs import repository as packs
from cellscribe.modules.delivery.packs.cover import author_of, check_edit
from cellscribe.modules.delivery.packs.problems import NOT_READY
from cellscribe.modules.delivery.packs.schemas import CoverNoteUpdate
from cellscribe.modules.delivery.packs.view import WAITING_NOTE, cover_view
from cellscribe.modules.delivery.reports.manifest import manifest_hash

EMPTY = FieldError(pointer="/text", detail="Write the cover note before you save it.")


def _guard(row: Mapping[str, Any] | None) -> tuple[dict[str, Any], dict[str, Any]]:
    if row is None or not (row["structure"] or {}).get("pack", {}).get("cover_note"):
        raise ProblemError(NOT_FOUND)
    if row["status"] == "waiting_for_approval":
        raise ProblemError(FORBIDDEN, WAITING_NOTE)
    if row["status"] != "built":
        raise ProblemError(NOT_READY)
    return dict(row["structure"]), dict(row["structure"]["pack"]["cover_note"])


async def _save(
    session: AsyncSession, context: WorkspaceContext, pack_id: UUID, structure: dict[str, Any], body: str
) -> dict[str, Any]:
    pack = structure["pack"]
    clean, check = check_edit(body, pack)
    if not clean:
        raise ProblemError(VALIDATION, errors=[EMPTY])
    known = await shared.names(session)
    old = pack["cover_note"]
    name = known.get(context.user_id) or shared.FORMER
    new = {
        **old,
        "text": clean,
        "check": check,
        "written_by": author_of(context.user_id, name),
        "written_at": datetime.now(UTC).isoformat(),
        "version": int(old["version"]) + 1,
    }
    structure["pack"] = {**pack, "cover_note": new}
    await packs.save(session, pack_id, structure, manifest_hash(structure), {})
    await repository.audit(
        session,
        "compliance_pack.cover_note_edited",
        f"delivery.report:{pack_id}",
        {"version": new["version"]},
    )
    return new


async def update_cover_note(
    context: WorkspaceContext, asked: RequestKey, pack_id: UUID, expected: IfMatch, body: CoverNoteUpdate
) -> JSONResponse:
    async def work(session: AsyncSession) -> Answer:
        structure, cover = _guard(await packs.lock(session, pack_id))
        require_match(expected, int(cover["version"]))
        new = await _save(session, context, pack_id, structure, body.text)
        shown = cover_view(new, "draft", context)
        if shown is None:
            raise LookupError("cover note")
        return Answer(200, shown, {"ETag": etag(shown.version)})

    return await run_once(context, asked, work)


# updateCoverNote: the new text is number-checked, saved as a new version, and the pack's hash changes.
