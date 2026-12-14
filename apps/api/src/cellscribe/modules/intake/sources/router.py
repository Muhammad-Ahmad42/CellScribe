from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Path, Query
from fastapi.responses import JSONResponse

from cellscribe.core.access.workspace import WorkspaceContext, require
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.etags import IfMatch, if_match
from cellscribe.core.idempotency.service import RequestKey, request_key
from cellscribe.modules.intake.sources import service
from cellscribe.modules.intake.sources.schemas import Source, SourcePage, SourceUpdate

router = APIRouter(prefix="/v1/workspaces/{ws}", tags=["settings"])


@router.get(
    "/sources",
    operation_id="listSources",
    response_model=SourcePage,
    summary="List the workspace's data sources",
    description=(
        "Each source with its state worked out now in the workspace's time zone, its last file, its "
        "mailbox and the actions the caller may take. The mailbox comes first. Needs sources.read."
    ),
)
async def list_sources(
    context: Annotated[WorkspaceContext, Depends(require(Capability.SOURCES_READ))],
    limit: Annotated[int, Query(ge=1, le=200, description="How many items a page holds.")] = 50,
    cursor: Annotated[
        str | None, Query(min_length=1, description="The next_cursor of the page before.")
    ] = None,
) -> SourcePage:
    return await service.list_sources(context, cursor, limit)


@router.patch(
    "/sources/{sourceId}",
    operation_id="updateSource",
    response_model=Source,
    summary="Pause or resume a source, or set its usual arrival",
    description=(
        "Pauses or resumes the mailbox, which keeps arriving mail and loads nothing until it resumes, or "
        "sets when the daily file is due. Needs If-Match and sources.manage."
    ),
)
async def update_source(
    context: Annotated[WorkspaceContext, Depends(require(Capability.SOURCES_MANAGE))],
    expected: Annotated[IfMatch, Depends(if_match)],
    asked: Annotated[RequestKey, Depends(request_key)],
    source_id: Annotated[UUID, Path(alias="sourceId")],
    update: SourceUpdate,
) -> JSONResponse:
    return await service.update_source(context, asked, expected, source_id, update)


# The sources' routes for J7: the list and a source's pause and usual arrival.
