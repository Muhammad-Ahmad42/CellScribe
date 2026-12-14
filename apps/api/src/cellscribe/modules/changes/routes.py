from typing import Annotated, Literal
from uuid import UUID

from fastapi import APIRouter, Depends, Path, Query
from fastapi.responses import JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.checks import check_capability, check_release
from cellscribe.core.access.workspace import WorkspaceContext, require, workspace_context
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.etags import IfMatch, etag, if_match
from cellscribe.core.idempotency.service import Answer, RequestKey, request_key, run_once
from cellscribe.core.problems import VALIDATION, FieldError, ProblemError
from cellscribe.core.releases import FlagName
from cellscribe.modules.changes import service
from cellscribe.modules.changes.schemas import ChangeCreate, ChangeDetail, ChangePage
from cellscribe.modules.changes.testpoints import PointList
from cellscribe.modules.changes.verification_schemas import Verification, VerificationRerunAccepted

router = APIRouter(tags=["changes"])
Reader = Annotated[WorkspaceContext, Depends(require(Capability.CHANGES_READ, release=FlagName.CHANGES))]
Registrar = Annotated[
    WorkspaceContext, Depends(require(Capability.CHANGES_REGISTER, release=FlagName.CHANGES))
]
Runner = Annotated[WorkspaceContext, Depends(require(Capability.VERIFICATIONS_RUN, release=FlagName.CHANGES))]
Key = Annotated[RequestKey, Depends(request_key)]
ChangeId = Annotated[UUID, Path(alias="changeId", description="The change's ID.")]
VerificationId = Annotated[UUID, Path(alias="verificationId", description="The verdict's ID.")]
Limit = Annotated[int, Query(ge=1, le=200, description="How many items a page holds.")]
Cursor = Annotated[str | None, Query(min_length=1, description="The next_cursor of the page before.")]


@router.get(
    "/changes",
    operation_id="listChanges",
    response_model=ChangePage,
    summary="List the registered changes, newest first",
    description="Newest first by when it was done or planned. Behind changes. Needs changes.read.",
)
async def list_changes(
    context: Reader,
    verdict: Annotated[
        Literal["waiting", "pass", "fail", "not_enough_data"] | None,
        Query(description="One verdict chip; left out for all."),
    ] = None,
    limit: Limit = 50,
    cursor: Cursor = None,
) -> ChangePage:
    async with context.transaction() as session:
        return await service.read_page(session, context, verdict, (cursor, limit))


@router.post(
    "/changes",
    operation_id="registerChange",
    response_model=ChangeDetail,
    status_code=201,
    summary="Register a change made elsewhere",
    description="Records the change and schedules its verdict after the window. Needs changes.register.",
)
async def register_change(context: Registrar, asked: Key, body: ChangeCreate) -> JSONResponse:
    async def work(session: AsyncSession) -> Answer:
        return await service.register_change(session, context, body)

    return await run_once(context, asked, work)


@router.get(
    "/changes/{changeId}",
    operation_id="getChange",
    response_model=ChangeDetail,
    summary="Get one change with its verdicts",
    description="The change with every cell, its rollback plan, its verdicts and a running comparison.",
)
async def get_change(context: Reader, change_id: ChangeId) -> ChangeDetail:
    async with context.transaction() as session:
        return await service.read_change(session, change_id)


@router.post(
    "/changes/{changeId}/verifications",
    operation_id="rerunVerification",
    response_model=VerificationRerunAccepted,
    status_code=202,
    summary="Run a change's comparison again",
    description="Queues the comparison; earlier verdicts are kept. Needs verifications.run.",
)
async def rerun(context: Runner, change_id: ChangeId, asked: Key) -> JSONResponse:
    async def work(session: AsyncSession) -> Answer:
        return await service.rerun(session, change_id)

    return await run_once(context, asked, work)


def _cells(value: str | None) -> list[int]:
    try:
        found = [int(each) for each in (value or "").split(",") if each.strip()]
    except ValueError as error:
        raise ProblemError(
            VALIDATION, errors=[FieldError(pointer="/cells", detail="is not a list of keys")]
        ) from error
    if len(found) > 50 or any(each < 1 for each in found):
        raise ProblemError(VALIDATION, errors=[FieldError(pointer="/cells", detail="is not valid")])
    return found


async def points_context(
    context: Annotated[WorkspaceContext, Depends(workspace_context)],
) -> WorkspaceContext:
    check_release(FlagName.CHANGES, context.overrides)
    check_release(FlagName.FIELD, context.overrides)
    check_capability(Capability.CHANGES_READ, context.capabilities)
    check_capability(Capability.CELLS_READ, context.capabilities)
    return context


@router.get(
    "/changes/{changeId}/test-points",
    operation_id="listTestPoints",
    response_model=PointList,
    tags=["field"],
    summary="List the test points proposed around a change's cells",
    description="One point at each site and one 200 m along each sector, at most 12. Needs changes.read.",
)
async def list_test_points(
    context: Annotated[WorkspaceContext, Depends(points_context)],
    change_id: ChangeId,
    cells: Annotated[
        str | None, Query(max_length=400, description="Chosen cell keys, comma-separated.")
    ] = None,
) -> PointList:
    async with context.transaction() as session:
        return await service.read_test_points(session, change_id, _cells(cells))


@router.get(
    "/verifications/{verificationId}",
    operation_id="getVerification",
    response_model=Verification,
    summary="Get one verdict of a change",
    description="The comparison per KPI and cell; its version is the ETag. Needs changes.read.",
)
async def get_verification(context: Reader, verification_id: VerificationId) -> JSONResponse:
    async with context.transaction() as session:
        found = await service.read_verification(session, context, verification_id)
    return JSONResponse(found.model_dump(mode="json"), headers={"ETag": etag(found.version)})


@router.post(
    "/verifications/{verificationId}/acceptance",
    operation_id="acceptVerification",
    response_model=Verification,
    summary="Accept a verdict",
    description="Records who accepted the verdict and when. Needs verifications.run and If-Match.",
)
async def accept_verification(
    context: Runner,
    verification_id: VerificationId,
    expected: Annotated[IfMatch, Depends(if_match)],
    asked: Key,
) -> JSONResponse:
    async def work(session: AsyncSession) -> Answer:
        return await service.accept(session, context, verification_id, expected)

    return await run_once(context, asked, work)


# The change routes: list, register, read, run again, test points, a verdict and its acceptance.
