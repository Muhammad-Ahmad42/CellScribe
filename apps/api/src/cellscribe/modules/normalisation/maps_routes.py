from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Path, Query, Request
from fastapi.responses import JSONResponse

from cellscribe.core.access.workspace import WorkspaceContext, require
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.idempotency.service import RequestKey, request_key
from cellscribe.integrations.storage.route import storage_of
from cellscribe.modules.normalisation import maps, source_test
from cellscribe.modules.normalisation.maps_schemas import ColumnMap, ColumnMapUpdate
from cellscribe.modules.normalisation.settings_guard import WriteGuard, write_guard
from cellscribe.modules.normalisation.source_test_schemas import (
    SourceTest,
    SourceTestAccepted,
    SourceTestRequest,
    TestRejectPage,
)

router = APIRouter(tags=["settings"])
Source = Annotated[UUID, Path(alias="sourceId", description="The source's ID.")]
Limit = Annotated[int, Query(ge=1, le=200, description="How many items a page holds.")]
Cursor = Annotated[str | None, Query(min_length=1, description="The next_cursor of the page before.")]


@router.get(
    "/sources/{sourceId}/column-map",
    operation_id="getColumnMap",
    response_model=ColumnMap,
    summary="Get a source's column map against its last file",
    description=(
        "The current map version set against the columns of the source's last file, with the vendor pack "
        "it was read as and the actions on offer. The ETag is the map's version. Needs sources.read."
    ),
)
async def get_column_map(
    request: Request,
    context: Annotated[WorkspaceContext, Depends(require(Capability.SOURCES_READ))],
    source_id: Source,
) -> JSONResponse:
    return await maps.get_column_map(context, storage_of(request).storage, source_id)


@router.patch(
    "/sources/{sourceId}/column-map",
    operation_id="saveColumnMap",
    response_model=ColumnMap,
    summary="Save a new version of a source's column map",
    description=(
        "The whole map, saved as a new version for files loaded from then on. J8's rules answer 422 with a "
        "pointer per row and save nothing. Needs If-Match and sources.manage."
    ),
)
async def save_column_map(
    request: Request,
    context: Annotated[WorkspaceContext, Depends(require(Capability.SOURCES_MANAGE))],
    guard: Annotated[WriteGuard, Depends(write_guard)],
    source_id: Source,
    update: ColumnMapUpdate,
) -> JSONResponse:
    return await maps.save_column_map(context, storage_of(request).storage, source_id, guard, update)


@router.post(
    "/sources/{sourceId}/test",
    operation_id="testSource",
    status_code=202,
    response_model=SourceTestAccepted,
    summary="Test a source's last file with the saved or a draft map",
    description=(
        "A job reads the source's last file with the saved map, or the draft in the body, and writes "
        "nothing to kpi or net. One test per source at a time (409). Needs sources.manage."
    ),
)
async def run_source_test(
    context: Annotated[WorkspaceContext, Depends(require(Capability.SOURCES_MANAGE))],
    asked: Annotated[RequestKey, Depends(request_key)],
    source_id: Source,
    body: SourceTestRequest | None = None,
) -> JSONResponse:
    return await source_test.start_test(context, asked, source_id, body)


@router.get(
    "/sources/{sourceId}/tests/{testId}",
    operation_id="getSourceTest",
    response_model=SourceTest,
    summary="Get a source test's state and result",
    description="The test's step while it runs and its counts once it ends. Needs sources.read.",
)
async def get_source_test(
    context: Annotated[WorkspaceContext, Depends(require(Capability.SOURCES_READ))],
    source_id: Source,
    test_id: Annotated[UUID, Path(alias="testId", description="A test of this source.")],
) -> SourceTest:
    return await source_test.get_test(context, source_id, test_id)


@router.get(
    "/sources/{sourceId}/tests/{testId}/rejects",
    operation_id="listSourceTestRejects",
    response_model=TestRejectPage,
    summary="List the rows a test would reject",
    description="The rows the test would reject, in row order, with their reasons. Needs sources.read.",
)
async def list_source_test_rejects(
    context: Annotated[WorkspaceContext, Depends(require(Capability.SOURCES_READ))],
    source_id: Source,
    test_id: Annotated[UUID, Path(alias="testId", description="A finished test of this source.")],
    limit: Limit = 50,
    cursor: Cursor = None,
) -> TestRejectPage:
    return await source_test.list_test_rejects(context, source_id, test_id, cursor, limit)


# The settings routes for J8: a source's column map, its test and the test's rejected rows.
