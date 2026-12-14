import asyncio
import json
import os
import shutil
from collections.abc import AsyncGenerator
from datetime import UTC, datetime
from pathlib import Path

from fastapi import Request
from sqlalchemy.ext.asyncio import AsyncSession
from starlette.datastructures import UploadFile
from starlette.formparsers import MultiPartParser

from cellscribe.core.access.organisation import OrganisationContext
from cellscribe.core.licence.models import LicenceState, LicenceStatus
from cellscribe.core.licence.service import PATH_VARIABLE, PUBLIC_KEY_VARIABLE, read_licence
from cellscribe.core.licence.verify import verify_licence
from cellscribe.core.problems import UNAVAILABLE, VALIDATION, FieldError, ProblemError, ProblemType
from cellscribe.modules.admin.platform import audit
from cellscribe.modules.admin.platform.org_workspaces import organisation_name
from cellscribe.modules.commercial.licence import LicenceRead, read_view

MAX_BYTES = 1_000_000
WRAPPING_BYTES = 65_536
TOO_LARGE = ProblemType("/problems/file-too-large", "Too large", 413)
WRONG_TYPE = ProblemType("/problems/unsupported-file-type", "Wrong type", 415)
MALFORMED = ProblemType("/problems/licence-malformed", "Not a licence file", 422)
BAD_SIGNATURE = ProblemType("/problems/licence-signature-invalid", "Signature doesn't match", 422)
WRONG_ORGANISATION = ProblemType(
    "/problems/licence-wrong-organisation", "Another organisation's licence", 422
)
OLDER = ProblemType("/problems/licence-older", "An older licence", 422)


def too_large() -> ProblemError:
    return ProblemError(TOO_LARGE, "This file is too large.")


def declared_too_large(request: Request) -> bool:
    declared = request.headers.get("content-length", "")
    return declared.isdigit() and int(declared) > MAX_BYTES + WRAPPING_BYTES


async def capped(request: Request) -> AsyncGenerator[bytes, None]:
    total = 0
    async for chunk in request.stream():
        total += len(chunk)
        if total > MAX_BYTES + WRAPPING_BYTES:
            raise too_large()
        yield chunk


async def receive(request: Request) -> bytes:
    if declared_too_large(request):
        raise too_large()
    form = await MultiPartParser(request.headers, capped(request), max_files=1, max_fields=1).parse()
    part = form.get("file")
    if not isinstance(part, UploadFile):
        detail = "Choose a licence file."
        raise ProblemError(VALIDATION, detail, [FieldError(pointer="/file", detail=detail)])
    data = await part.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES:
        raise too_large()
    try:
        json.loads(data)
    except ValueError as error:
        raise ProblemError(WRONG_TYPE, "Choose a licence file.") from error
    return data


def refusal_for(status: LicenceStatus) -> ProblemError:
    reason = status.reason or ""
    if "public key" in reason:
        return ProblemError(UNAVAILABLE, "This install has no licence key to check files with.")
    if "signature" in reason:
        return ProblemError(BAD_SIGNATURE, "This licence's signature doesn't match. Ask for a new file.")
    return ProblemError(MALFORMED, "This isn't a CellScribe licence file.")


def write_file(path: Path, raw: bytes, kept: str | None) -> None:
    if path.exists() and kept is not None:
        shutil.copy2(path, path.with_name(f"{path.name}.{kept}.previous"))
    fresh = path.with_name(path.name + ".new")
    fresh.write_bytes(raw)
    fresh.replace(path)


async def install(context: OrganisationContext, session: AsyncSession, raw: bytes) -> LicenceRead:
    path_text = os.environ.get(PATH_VARIABLE, "").strip()
    key = os.environ.get(PUBLIC_KEY_VARIABLE, "").strip()
    if not path_text or not key:
        raise ProblemError(UNAVAILABLE, "This install has no place to keep a licence file.")
    now = datetime.now(UTC)
    found = verify_licence(raw, key, now)
    if found.state in (LicenceState.INVALID, LicenceState.MISSING):
        raise refusal_for(found)
    name = await organisation_name(session, context.organisation_id)
    if name is None or (found.customer or "").casefold() != name.casefold():
        raise ProblemError(WRONG_ORGANISATION, "This licence is for another organisation.")
    current = read_licence(now=now)
    if current.issued_at is not None and found.issued_at is not None and found.issued_at < current.issued_at:
        raise ProblemError(OLDER, "This licence is older than the one in force. Ask for the latest file.")
    try:
        await asyncio.to_thread(write_file, Path(path_text), raw, current.licence_id)
    except OSError as error:
        raise ProblemError(UNAVAILABLE, "The licence file could not be saved.") from error
    detail = {"licence_id": found.licence_id, "expires_at": str(found.expires_at)}
    target = f"core.organisation:{context.organisation_id}"
    await audit.organisation_event(session, context.organisation_id, "licence.installed", target, detail)
    return read_view(context, now)


# J19's install: size and type, signature, organisation and age checked, then the file replaced and audited.
