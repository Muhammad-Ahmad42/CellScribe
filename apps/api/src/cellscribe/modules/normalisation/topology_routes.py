from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Header, Path, Query, Request
from fastapi.responses import Response

from cellscribe.core.access.workspace import WorkspaceContext, require
from cellscribe.core.authz.capabilities import Capability
from cellscribe.integrations.storage.route import storage_of
from cellscribe.modules.intake.service import UploadProblemError, received_upload, upload_problem_response
from cellscribe.modules.normalisation import topology
from cellscribe.modules.normalisation.topology_schemas import (
    TopologyImportAccepted,
    TopologyImportPage,
    TopologyRejectPage,
)

router = APIRouter(tags=["settings"])
Limit = Annotated[int, Query(ge=1, le=200, description="How many items a page holds.")]
Cursor = Annotated[str | None, Query(min_length=1, description="The next_cursor of the page before.")]
UPLOAD_BODY = {
    "required": True,
    "content": {
        "multipart/form-data": {
            "schema": {
                "type": "object",
                "required": ["file"],
                "additionalProperties": False,
                "properties": {"file": {"type": "string", "format": "binary"}},
            }
        }
    },
}


@router.get(
    "/topology-imports",
    operation_id="listTopologyImports",
    response_model=TopologyImportPage,
    summary="List the site list imports",
    description="Imports newest first, with what CellScribe holds now. Needs sources.read.",
)
async def list_topology_imports(
    context: Annotated[WorkspaceContext, Depends(require(Capability.SOURCES_READ))],
    limit: Limit = 50,
    cursor: Cursor = None,
) -> TopologyImportPage:
    return await topology.list_imports(context, cursor, limit)


@router.post(
    "/topology-imports",
    operation_id="importTopology",
    status_code=202,
    response_model=TopologyImportAccepted,
    openapi_extra={"requestBody": UPLOAD_BODY},
    summary="Upload the site and cell list",
    description=(
        "One CSV or XLSX file of at most 50,000,000 bytes, scanned before it is parsed. Rows add or "
        "update sites, cells and groups; nothing is deleted. Retried by its key and file hash. "
        "Needs cells.manage."
    ),
)
async def import_topology(
    request: Request,
    context: Annotated[WorkspaceContext, Depends(require(Capability.CELLS_MANAGE))],
    key: Annotated[str, Header(alias="Idempotency-Key", min_length=1, max_length=255)],
) -> Response:
    store = storage_of(request).storage
    try:
        async with received_upload(request) as received:
            return await topology.import_topology(context, request, store, key, received)
    except UploadProblemError as error:
        return upload_problem_response(request, error)


@router.get(
    "/topology-imports/{importId}/rejects",
    operation_id="listTopologyImportRejects",
    response_model=TopologyRejectPage,
    summary="List a site list import's rejected rows",
    description="The rows that failed the checks, in row order, with their reasons. Needs sources.read.",
)
async def list_topology_import_rejects(
    context: Annotated[WorkspaceContext, Depends(require(Capability.SOURCES_READ))],
    import_id: Annotated[UUID, Path(alias="importId", description="One of the workspace's imports.")],
    limit: Limit = 50,
    cursor: Cursor = None,
) -> TopologyRejectPage:
    return await topology.list_import_rejects(context, import_id, cursor, limit)


# The site list routes for J7: the imports with their totals, the upload and the rejected rows.
