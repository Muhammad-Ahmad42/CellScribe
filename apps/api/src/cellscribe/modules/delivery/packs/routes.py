from typing import Annotated, Any
from uuid import UUID

from fastapi import APIRouter, Depends, Path, Query
from fastapi.responses import JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext, require
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.etags import IfMatch, if_match
from cellscribe.core.idempotency.service import RequestKey, request_key
from cellscribe.core.problems import NOT_FOUND, ProblemError
from cellscribe.core.releases import FlagName
from cellscribe.modules.delivery import repository, shared
from cellscribe.modules.delivery.packs import cells, edit, submit
from cellscribe.modules.delivery.packs import repository as packs
from cellscribe.modules.delivery.packs.schemas import (
    CompliancePack,
    CoverNote,
    CoverNoteUpdate,
    PackApprovalRequest,
    PackCellPage,
    PackPage,
)
from cellscribe.modules.delivery.packs.subject import SUBJECT
from cellscribe.modules.delivery.packs.view import state_of, to_pack, to_row
from cellscribe.modules.workflow import service as workflow

router = APIRouter(tags=["reports"])
FLAG = FlagName.COMPLIANCE_PACKS
Reader = Annotated[WorkspaceContext, Depends(require(Capability.COMPLIANCE_PACKS_READ, release=FLAG))]
Editor = Annotated[WorkspaceContext, Depends(require(Capability.COMPLIANCE_PACKS_EDIT, release=FLAG))]
Key = Annotated[RequestKey, Depends(request_key)]
Match = Annotated[IfMatch, Depends(if_match)]
PackId = Annotated[UUID, Path(alias="packId", description="The pack's ID, its report's ID.")]
Cursor = Annotated[str | None, Query(min_length=1, description="The next_cursor of the page before.")]


async def _row(session: AsyncSession, pack_id: UUID) -> dict[str, Any]:
    found = await repository.get_report(session, pack_id)
    if found is None or found["kind"] != packs.KIND:
        raise ProblemError(NOT_FOUND)
    return dict(found)


@router.get(
    "/compliance-packs",
    operation_id="listCompliancePacks",
    response_model=PackPage,
    summary="List the compliance packs, newest first",
    description="G3's Packs card, with the pack to open by default. Needs compliance_packs.read.",
)
async def list_packs(
    context: Reader, limit: Annotated[int, Query(ge=1, le=200)] = 20, cursor: Cursor = None
) -> PackPage:
    async with context.transaction() as session:
        offset, fetch = shared.page_bounds(cursor, limit)
        rows = await packs.page(session, offset, fetch)
        data = []
        for each in rows[:limit]:
            approval = await workflow.approval_of_subject(session, context, SUBJECT, each["id"])
            data.append(to_row(each, state_of(str(each["status"]), approval)))
        default = await packs.default_id(session)
    return PackPage(
        data=data,
        next_cursor=shared.next_cursor(offset, limit, len(rows)),
        default_pack_id=default,
        stale=None,
    )


@router.get(
    "/compliance-packs/{packId}",
    operation_id="getCompliancePack",
    response_model=CompliancePack,
    summary="Get one compliance pack",
    description="The pack's KPIs, cover note, recipients and approval. Needs compliance_packs.read.",
)
async def get_pack(context: Reader, pack_id: PackId) -> CompliancePack:
    async with context.transaction() as session:
        row = await _row(session, pack_id)
        approval = await workflow.approval_of_subject(session, context, SUBJECT, pack_id)
        return to_pack(row, context, approval)


@router.get(
    "/compliance-packs/{packId}/cells",
    operation_id="listCompliancePackCells",
    response_model=PackCellPage,
    summary="List the cells pulling a pack's KPI down",
    description="Worst first, 10 a page, for one KPI slot. Needs compliance_packs.read.",
)
async def list_cells(
    context: Reader,
    pack_id: PackId,
    kpi: Annotated[int | None, Query(ge=1, description="The KPI's slot.")] = None,
    limit: Annotated[int, Query(ge=1, le=200)] = 10,
    cursor: Cursor = None,
) -> PackCellPage:
    async with context.transaction() as session:
        row = await _row(session, pack_id)
    return cells.cell_page(row, kpi, cursor, limit)


@router.post(
    "/compliance-packs/{packId}/approval",
    operation_id="submitCompliancePack",
    response_model=None,
    status_code=201,
    summary="Send a compliance pack for approval",
    description="Asks for the pack's approval with the hash the person saw. Needs compliance_packs.edit.",
)
async def submit_pack(
    context: Editor, asked: Key, pack_id: PackId, body: PackApprovalRequest
) -> JSONResponse:
    return await submit.submit(context, asked, pack_id, body)


@router.patch(
    "/compliance-packs/{packId}/cover-note",
    operation_id="updateCoverNote",
    response_model=CoverNote,
    summary="Edit a compliance pack's cover note",
    description="Checks the figures and writes a new version under If-Match. Needs compliance_packs.edit.",
)
async def update_cover_note(
    context: Editor, asked: Key, expected: Match, pack_id: PackId, body: CoverNoteUpdate
) -> JSONResponse:
    return await edit.update_cover_note(context, asked, pack_id, expected, body)


# The compliance pack routes of G3: list, read, cells, send for approval and the cover note edit.
