from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Header, Path, Request
from fastapi.responses import Response

from cellscribe.core.access.workspace import WorkspaceContext, require
from cellscribe.core.authz.capabilities import Capability
from cellscribe.integrations.storage.route import storage_of
from cellscribe.modules.intake import service
from cellscribe.modules.intake.schemas import FileAccepted, FileStatus
from cellscribe.modules.intake.upload import service as upload
from cellscribe.modules.intake.upload.limits import count_upload
from cellscribe.modules.intake.upload.problems import UploadProblemError, upload_problem_response
from cellscribe.modules.intake.upload.receive import received_upload

router = APIRouter(prefix="/v1/workspaces/{ws}", tags=["loads"])


@router.get(
    "/files/{fileId}",
    operation_id="getFile",
    response_model=FileStatus,
    summary="Get a received file's state, step and load",
    description=(
        "The file as it stands: its state, the server step while it is checked, then its load and data "
        "health, or why it failed. Another workspace's file is not found. Needs loads.read."
    ),
)
async def get_file(
    context: Annotated[WorkspaceContext, Depends(require(Capability.LOADS_READ))],
    file_id: Annotated[UUID, Path(alias="fileId")],
) -> FileStatus:
    return await service.get_file(context, file_id)


UPLOAD_BODY = {
    "required": True,
    "content": {
        "multipart/form-data": {
            "schema": {
                "type": "object",
                "required": ["file"],
                "additionalProperties": False,
                "properties": {
                    "file": {"type": "string", "format": "binary"},
                    "replaces_load_id": {"type": "string", "format": "uuid"},
                },
            }
        }
    },
}


@router.post(
    "/files",
    operation_id="uploadFile",
    status_code=202,
    response_model=FileAccepted,
    openapi_extra={"requestBody": UPLOAD_BODY},
    summary="Upload one KPI file",
    description=(
        "One CSV or XLSX file of at most 50,000,000 bytes, judged by its content alone. It is stored, "
        "scanned and checked by its job. A file already received answers 409. Retried by its key, "
        "file hash, cleaned name and replaced load. Needs files.upload."
    ),
)
async def upload_file(
    request: Request,
    context: Annotated[WorkspaceContext, Depends(require(Capability.FILES_UPLOAD))],
    key: Annotated[str, Header(alias="Idempotency-Key", min_length=1, max_length=255)],
) -> Response:
    store = storage_of(request).storage
    await count_upload(context, request)
    try:
        async with received_upload(request) as received:
            return await upload.upload_file(context, request, store, key, received)
    except UploadProblemError as error:
        return upload_problem_response(request, error)


# Intake's routes: the file status read for E3 and O11, and the upload of one file.
