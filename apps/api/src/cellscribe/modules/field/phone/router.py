from dataclasses import dataclass
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query, Response
from fastapi.responses import JSONResponse

from cellscribe.core.access.device import DeviceMember
from cellscribe.core.etags import etag
from cellscribe.core.idempotency.service import RequestKey, request_key
from cellscribe.modules.field.phone import batches, sessions, visits
from cellscribe.modules.field.phone.access import phone_member
from cellscribe.modules.field.phone.device_route import DeviceRoute
from cellscribe.modules.field.phone.schemas_batch import SessionResultsBatch, SessionSamplesBatch
from cellscribe.modules.field.phone.schemas_upload import FieldSessionCreate, UploadAck, UploadStatus
from cellscribe.modules.field.phone.schemas_visit import VisitFinish, VisitOut, VisitPageOut

router = APIRouter(prefix="/v1/workspaces/{ws}", tags=["field"], route_class=DeviceRoute)
Member = Annotated[DeviceMember, Depends(phone_member)]
Asked = Annotated[RequestKey, Depends(request_key)]


@dataclass(frozen=True)
class Download:
    since: str | None
    cursor: str | None
    limit: int | None


def download(
    assigned_to: Annotated[str, Query(pattern="^me$")] = "me",
    since: Annotated[str | None, Query(min_length=1, max_length=200)] = None,
    cursor: Annotated[str | None, Query(min_length=1, max_length=200)] = None,
    limit: Annotated[int | None, Query(ge=1, le=200)] = None,
) -> Download:
    return Download(since, cursor, limit)


@router.get(
    "/visits",
    operation_id="listVisits",
    response_model=VisitPageOut,
    include_in_schema=False,
    summary="Download the phone's assigned visits (field app, V1)",
    description="With a device token and assigned_to=me: changed visits, removed ones and a sync cursor.",
)
async def list_visits(
    ws: UUID, member: Member, asked: Annotated[Download, Depends(download)]
) -> VisitPageOut:
    return await visits.list_assigned(member, ws, asked.since, asked.cursor, asked.limit)


@router.get(
    "/visits/{visit_id}",
    operation_id="getVisit",
    response_model=VisitOut,
    include_in_schema=False,
    summary="Read one of the phone's visits (field app, V1)",
    description="A visit that is not the caller's, or left the phone, answers 404.",
)
async def get_visit(ws: UUID, visit_id: UUID, member: Member, response: Response) -> VisitOut:
    found = await visits.get_visit(member, ws, visit_id)
    response.headers["ETag"] = etag(found.version)
    return found


@router.post(
    "/visits/{visit_id}/finish",
    operation_id="finishVisit",
    response_model=VisitOut,
    summary="Finish a field visit from the phone (V1)",
    description="Idempotent: a repeat keeps the first finished_at and answers the visit as it is.",
)
async def finish_visit(
    ws: UUID, visit_id: UUID, member: Member, asked: Asked, body: VisitFinish
) -> JSONResponse:
    return await sessions.finish_visit(member, ws, visit_id, asked, body)


@router.post(
    "/sessions",
    operation_id="createFieldSession",
    response_model=UploadStatus,
    status_code=201,
    summary="Send a saved field session from the phone (V1)",
    description="Idempotent by the session's ID; the session is receiving until its counts match.",
)
async def create_session(ws: UUID, member: Member, asked: Asked, body: FieldSessionCreate) -> JSONResponse:
    return await sessions.create_session(member, ws, asked, body)


@router.post(
    "/sessions/{session_id}/samples",
    operation_id="uploadSessionSamples",
    response_model=UploadAck,
    summary="Send a batch of a session's radio samples from the phone (V1)",
    description="Up to 200 samples, idempotent by sample ID; a repeat counts as a duplicate.",
)
async def upload_samples(
    ws: UUID, session_id: UUID, member: Member, asked: Asked, body: SessionSamplesBatch
) -> JSONResponse:
    return await batches.send_samples(member, ws, asked, session_id, body)


@router.post(
    "/sessions/{session_id}/results",
    operation_id="uploadSessionResults",
    response_model=UploadAck,
    summary="Send a batch of a session's test results from the phone (V1)",
    description="Up to 200 results, idempotent by result ID; a repeat counts as a duplicate.",
)
async def upload_results(
    ws: UUID, session_id: UUID, member: Member, asked: Asked, body: SessionResultsBatch
) -> JSONResponse:
    return await batches.send_results(member, ws, asked, session_id, body)


# The phone's routes on the workspace paths: they answer a device token only, ahead of the web's routes.
