from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Path, Query
from fastapi.responses import JSONResponse

from cellscribe.core.access.workspace import WorkspaceContext, require
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.etags import IfMatch, if_match
from cellscribe.core.idempotency.service import RequestKey, request_key
from cellscribe.core.releases import FlagName
from cellscribe.modules.field.web.cells import service
from cellscribe.modules.field.web.cells.schemas import CellCorrection, CellPage, CellRow
from cellscribe.modules.field.web.schemas_common import Rat
from cellscribe.modules.normalisation.service import CellFilter

router = APIRouter(tags=["network"])
Reader = Annotated[
    WorkspaceContext, Depends(require(Capability.CELLS_READ, release=FlagName.SITES_AND_CELLS))
]
Manager = Annotated[
    WorkspaceContext, Depends(require(Capability.CELLS_MANAGE, release=FlagName.SITES_AND_CELLS))
]
Key = Annotated[RequestKey, Depends(request_key)]
CellId = Annotated[int, Path(alias="cellId", ge=1, description="The cell's compact key.")]


def cell_filter(
    q: Annotated[
        str | None, Query(min_length=1, max_length=64, description="Part of a cell or site.")
    ] = None,
    rat: Annotated[Rat | None, Query(description="One technology.")] = None,
    region: Annotated[UUID | None, Query(description="One region group's ID.")] = None,
    cluster: Annotated[UUID | None, Query(description="One cluster group's ID.")] = None,
) -> CellFilter:
    return CellFilter(q, rat, region, cluster)


@router.get(
    "/cells",
    operation_id="listCells",
    response_model=CellPage,
    summary="List the workspace's cells with their sites (V1)",
    description=(
        "By name, with filters and a cursor. Behind sites_and_cells. Needs cells.read; a field engineer "
        "gets 403."
    ),
)
async def list_cells(
    context: Reader,
    found: Annotated[CellFilter, Depends(cell_filter)],
    limit: Annotated[int, Query(ge=1, le=200, description="How many items a page holds.")] = 50,
    cursor: Annotated[
        str | None, Query(min_length=1, description="The next_cursor of the page before.")
    ] = None,
) -> CellPage:
    return await service.list_page(context, found, cursor, limit)


@router.patch(
    "/cells/{cellId}",
    operation_id="correctCell",
    response_model=CellRow,
    summary="Correct one cell's site, identities or groups (V1)",
    description=(
        "Changed fields only, with If-Match. Needs cells.manage and sites_and_cells. "
        "Writes the audit event cell.corrected."
    ),
)
async def correct_cell(
    context: Manager,
    cell_id: CellId,
    body: CellCorrection,
    asked: Key,
    expected: Annotated[IfMatch, Depends(if_match)],
) -> JSONResponse:
    return await service.correct(context, asked, cell_id, body, expected)


# J9's two routes: the cell list and the correction of one cell.
