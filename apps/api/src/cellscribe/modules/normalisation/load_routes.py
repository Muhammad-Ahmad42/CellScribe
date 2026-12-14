from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Path, Query
from fastapi.responses import JSONResponse

from cellscribe.core.access.workspace import WorkspaceContext, require
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.idempotency.service import RequestKey, request_key
from cellscribe.modules.normalisation import day_reads, reads
from cellscribe.modules.normalisation.day_schemas import LoadCellPage, LoadDayPage, LoadPage
from cellscribe.modules.normalisation.load_schemas import (
    FileLoadAccepted,
    Load,
    RejectPage,
)
from cellscribe.modules.normalisation.reload import reload_file

router = APIRouter(tags=["loads"])
Reader = Annotated[WorkspaceContext, Depends(require(Capability.LOADS_READ))]
Manager = Annotated[WorkspaceContext, Depends(require(Capability.SOURCES_MANAGE))]
LoadId = Annotated[UUID, Path(alias="loadId", description="The load's ID.")]
Limit = Annotated[int, Query(ge=1, le=200, description="How many items a page holds.")]
Cursor = Annotated[str | None, Query(min_length=1, description="The next_cursor of the page before.")]


@router.get(
    "/loads",
    operation_id="listLoads",
    response_model=LoadPage,
    summary="List the workspace's day-level loads, newest day first",
    description=(
        "Each item is a day with its files' data health. Its id is the day's newest current load, which "
        "getLoad opens. Needs loads.read."
    ),
)
async def list_loads(context: Reader, limit: Limit = 50, cursor: Cursor = None) -> LoadPage:
    return await day_reads.list_loads(context, cursor, limit)


@router.get(
    "/loads/{loadId}",
    operation_id="getLoad",
    response_model=Load,
    summary="Get a load's data health with its files and rejected rows",
    description=(
        "Any load of a day opens it; the days, files and score are the day's. A load of another "
        "workspace is 404. Needs loads.read."
    ),
)
async def get_load(context: Reader, load_id: LoadId) -> Load:
    return await reads.get_load(context, load_id)


@router.get(
    "/loads/{loadId}/cells",
    operation_id="listLoadCells",
    response_model=LoadCellPage,
    summary="List the cells with findings over a load's days",
    description="Cells with missing days, outage days, /0 or NIL, most missing first. Needs loads.read.",
)
async def list_load_cells(
    context: Reader,
    load_id: LoadId,
    q: Annotated[
        str | None, Query(min_length=1, max_length=100, description="Part of a cell's name.")
    ] = None,
    limit: Limit = 50,
    cursor: Cursor = None,
) -> LoadCellPage:
    return await reads.list_cells(context, load_id, cursor, limit, q)


@router.get(
    "/loads/{loadId}/rejects",
    operation_id="listLoadRejects",
    response_model=RejectPage,
    summary="List a file's rejected rows",
    description="The rejected rows of one load in row order. Needs loads.read.",
)
async def list_load_rejects(
    context: Reader, load_id: LoadId, limit: Limit = 50, cursor: Cursor = None
) -> RejectPage:
    return await reads.list_rejects(context, load_id, cursor, limit)


@router.get(
    "/load-days",
    operation_id="listLoadDays",
    response_model=LoadDayPage,
    summary="List the days that hold a current load, newest first",
    description="The day-keyed view of the current loads, for choosing days to analyse. Needs loads.read.",
)
async def list_load_days(context: Reader, limit: Limit = 50, cursor: Cursor = None) -> LoadDayPage:
    return await day_reads.list_load_days(context, cursor, limit)


@router.post(
    "/files/{fileId}/loads",
    operation_id="loadFileAgain",
    response_model=FileLoadAccepted,
    status_code=202,
    summary="Load a file again with the saved map",
    description=(
        "Reads the last failed file again as a new load. A file whose last load did not fail, or "
        "with a load running, answers 409. Needs sources.manage."
    ),
)
async def load_file_again(
    context: Manager,
    asked: Annotated[RequestKey, Depends(request_key)],
    file_id: Annotated[UUID, Path(alias="fileId", description="A file the workspace received.")],
) -> JSONResponse:
    return await reload_file(context, asked, file_id)


# Load routes: loads, load days, a load's cells and rejected rows, and loading a file again.
