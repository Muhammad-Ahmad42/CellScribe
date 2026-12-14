from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Path
from fastapi.responses import JSONResponse

from cellscribe.core.access.workspace import WorkspaceContext, require
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.idempotency.service import RequestKey, request_key
from cellscribe.core.releases import FlagName
from cellscribe.modules.admin.platform.integrations import service
from cellscribe.modules.admin.platform.integrations.schemas import (
    Integration,
    IntegrationCreate,
    IntegrationList,
)

router = APIRouter(prefix="/v1/workspaces/{ws}", tags=["settings"])
Read = Annotated[
    WorkspaceContext, Depends(require(Capability.INTEGRATIONS_READ, release=FlagName.INTEGRATIONS))
]
Manage = Annotated[
    WorkspaceContext, Depends(require(Capability.INTEGRATIONS_MANAGE, release=FlagName.INTEGRATIONS))
]
Fresh = Annotated[
    WorkspaceContext,
    Depends(require(Capability.INTEGRATIONS_MANAGE, release=FlagName.INTEGRATIONS, fresh_check=True)),
]


@router.get(
    "/integrations",
    operation_id="listIntegrations",
    response_model=IntegrationList,
    summary="List the workspace's ticketing and chat connections (V1)",
    description="Not paged. With the kinds on offer and their fields. Needs integrations.read.",
)
async def list_integrations(context: Read) -> IntegrationList:
    return await service.list_integrations(context)


@router.post(
    "/integrations",
    operation_id="connectIntegration",
    status_code=201,
    response_model=Integration,
    summary="Connect a ticketing tool or a chat channel (V1)",
    description=(
        "The row starts not tested; the secret is stored sealed and never returned. Needs "
        "integrations.manage and a two-step check from the last 10 minutes. Writes integration.connected."
    ),
)
async def connect_integration(
    context: Fresh, body: IntegrationCreate, asked: Annotated[RequestKey, Depends(request_key)]
) -> JSONResponse:
    return await service.connect(context, asked, body)


@router.post(
    "/integrations/{integrationId}/test",
    operation_id="testIntegration",
    response_model=Integration,
    summary="Test a connection (V1)",
    description=(
        "Calls the system over https on public addresses only; a failed test is a 200 with a short "
        "reason. Needs integrations.manage. Writes integration.tested."
    ),
)
async def test_integration(
    context: Fresh,
    integration_id: Annotated[UUID, Path(alias="integrationId")],
    asked: Annotated[RequestKey, Depends(request_key)],
) -> JSONResponse:
    return await service.test(context, asked, integration_id)


# J15's connection routes: the list, connect (fresh check) and test.
