from typing import Annotated, Literal
from uuid import UUID

from fastapi import APIRouter, Depends, Path, Query, Response

from cellscribe.core.access.workspace import WorkspaceContext, require
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.releases import FlagName
from cellscribe.modules.field.web import session_export, session_pages
from cellscribe.modules.field.web.schemas_session import FieldSession, SessionSamplePage, SessionTrack
from cellscribe.modules.field.web.session_reads import build

router = APIRouter(tags=["field"])
Reader = Annotated[WorkspaceContext, Depends(require(Capability.FIELD_SESSIONS_READ, release=FlagName.FIELD))]
Exporter = Annotated[
    WorkspaceContext, Depends(require(Capability.FIELD_SESSIONS_EXPORT, release=FlagName.FIELD))
]
SessionId = Annotated[UUID, Path(alias="sessionId", description="The field session's ID.")]


@router.get(
    "/sessions/{sessionId}",
    operation_id="getFieldSession",
    response_model=FieldSession,
    summary="Get one field session with its places, results and verdict (V1)",
    description="A field engineer reads only sessions of visits assigned to them. Needs field_sessions.read.",
)
async def get_field_session(context: Reader, session_id: SessionId) -> FieldSession:
    async with context.transaction() as session:
        return await build(session, context, session_id)


@router.get(
    "/sessions/{sessionId}/samples",
    operation_id="listFieldSessionSamples",
    response_model=SessionSamplePage,
    summary="List a route session's radio readings (V1)",
    description="The table view of a route, by time, 50 a page. Needs field_sessions.read.",
)
async def list_field_session_samples(
    context: Reader,
    session_id: SessionId,
    limit: Annotated[int, Query(ge=1, le=200, description="How many items a page holds.")] = 50,
    cursor: Annotated[
        str | None, Query(min_length=1, description="The next_cursor of the page before.")
    ] = None,
) -> SessionSamplePage:
    return await session_pages.samples_page(context, session_id, limit, cursor)


@router.get(
    "/sessions/{sessionId}/track",
    operation_id="getFieldSessionTrack",
    response_model=SessionTrack,
    summary="Get a route session's line for the map (V1)",
    description="Simplified to 10 m and 2,000 points; a session at points answers 404. Needs sessions read.",
)
async def get_field_session_track(context: Reader, session_id: SessionId) -> SessionTrack:
    return await session_pages.track_of(context, session_id)


@router.get(
    "/sessions/{sessionId}/export",
    operation_id="exportFieldSession",
    summary="Download a field session's results as Excel (V1)",
    description="Three sheets with what has arrived so far; audited. Needs field_sessions.export.",
    response_class=Response,
)
async def export_field_session(
    context: Exporter,
    session_id: SessionId,
    format: Annotated[Literal["xlsx"], Query(description="The file's format; Excel only in V1.")],
) -> Response:
    data, name = await session_export.export_session(context, session_id)
    return Response(
        data,
        media_type=session_export.XLSX_TYPE,
        headers={"Content-Disposition": f'attachment; filename="{name}"'},
    )


# K14's routes: one session, its readings and track for a route, and the Excel export.
