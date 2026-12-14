import logging
from typing import Annotated

from fastapi import APIRouter, Query, Request
from fastapi.responses import StreamingResponse

from cellscribe.core.problems import NOT_FOUND, UNAVAILABLE, ProblemError
from cellscribe.integrations.storage.content import content_disposition, content_type
from cellscribe.integrations.storage.links import LINK_PATH, Purpose
from cellscribe.integrations.storage.settings import StorageRuntime

logger = logging.getLogger("cellscribe.storage")
router = APIRouter()

SERVED_HEADERS = {
    "Cache-Control": "private, no-store",
    "Content-Security-Policy": "default-src 'none'; sandbox",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
}


def storage_of(request: Request) -> StorageRuntime:
    found = getattr(request.app.state, "storage", None)
    if not isinstance(found, StorageRuntime):
        raise ProblemError(UNAVAILABLE)
    return found


@router.get(
    LINK_PATH,
    summary="Serve a signed file link",
    description=(
        "Serves one stored object without a session, only while its link's signature and 10-minute expiry "
        "hold. Every refusal is the same 404. Outside /v1 and the contract, like /healthz."
    ),
    include_in_schema=False,
)
async def serve_signed_file(
    request: Request,
    key: Annotated[str, Query(max_length=1024)],
    expires: Annotated[str, Query(max_length=12)],
    purpose: Annotated[str, Query(max_length=16)],
    sig: Annotated[str, Query(max_length=64)],
) -> StreamingResponse:
    runtime = storage_of(request)
    found = runtime.signer.verify(key, expires, purpose, sig)
    if found is None or not await runtime.storage.exists(found):
        logger.info("a signed link was refused")
        raise ProblemError(NOT_FOUND)
    shown: Purpose = "inline" if purpose == "inline" else "download"
    headers = {**SERVED_HEADERS, "Content-Disposition": content_disposition(found.name, shown)}
    return StreamingResponse(
        runtime.storage.chunks(found), media_type=content_type(found.name), headers=headers
    )


# The signed-link route: serves a stored object only while its signature and expiry hold, with safe headers.
