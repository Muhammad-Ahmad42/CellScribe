from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Path, Query, Response
from fastapi.responses import JSONResponse

from cellscribe.core.access.workspace import WorkspaceContext, require
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.idempotency.service import RequestKey, request_key
from cellscribe.core.releases import FlagName
from cellscribe.modules.admin.platform.api_keys import scopes, service
from cellscribe.modules.admin.platform.api_keys.schemas import (
    ApiKeyCreate,
    ApiKeyCreated,
    ApiKeyPage,
    ApiKeyScopeList,
)

router = APIRouter(prefix="/v1/workspaces/{ws}", tags=["settings"])
Manage = Annotated[
    WorkspaceContext, Depends(require(Capability.API_KEYS_MANAGE, release=FlagName.INTEGRATIONS))
]
Fresh = Annotated[
    WorkspaceContext,
    Depends(require(Capability.API_KEYS_MANAGE, release=FlagName.INTEGRATIONS, fresh_check=True)),
]


@router.get(
    "/api-keys/scopes",
    operation_id="listApiKeyScopes",
    response_model=ApiKeyScopeList,
    summary="List the scopes a key may take (V1)",
    description="The scope checkboxes and the longest expiry. Needs api_keys.manage. Flag integrations.",
)
async def list_scopes(context: Manage) -> ApiKeyScopeList:
    return scopes.scope_list()


@router.get(
    "/api-keys",
    operation_id="listApiKeys",
    response_model=ApiKeyPage,
    summary="List the workspace's integration keys (V1)",
    description="Newest first, revoked keys left out. Needs api_keys.manage. Flag integrations.",
)
async def list_keys(
    context: Manage,
    limit: Annotated[int, Query(ge=1, le=200, description="How many keys a page holds.")] = 50,
    cursor: Annotated[str | None, Query(min_length=1, description="The next_cursor before.")] = None,
) -> ApiKeyPage:
    return await service.list_keys(context, cursor, limit)


@router.post(
    "/api-keys",
    operation_id="createApiKey",
    status_code=201,
    response_model=ApiKeyCreated,
    summary="Create an integration key, shown once (V1)",
    description=(
        "Stores the key's hash and shows the value in this answer only; a replay answers with a null "
        "secret. Needs api_keys.manage and a two-step check from the last 10 minutes. "
        "Writes api_key.created."
    ),
)
async def create_key(
    context: Fresh, body: ApiKeyCreate, asked: Annotated[RequestKey, Depends(request_key)]
) -> JSONResponse:
    return await service.create(context, asked, body)


@router.delete(
    "/api-keys/{keyId}",
    operation_id="revokeApiKey",
    status_code=204,
    summary="Revoke an integration key (V1)",
    description="Anything using it stops at once; a key already revoked answers 404. Writes api_key.revoked.",
)
async def revoke_key(context: Fresh, key_id: Annotated[UUID, Path(alias="keyId")]) -> Response:
    await service.revoke(context, key_id)
    return Response(status_code=204)


# J15's key routes: scopes, the page, create (fresh check, shown once) and revoke.
