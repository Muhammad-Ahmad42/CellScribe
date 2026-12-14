from typing import Annotated

from fastapi import APIRouter, Depends, Response
from fastapi.responses import JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.workspace import WorkspaceContext, require
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.etags import IfMatch, etag, if_match
from cellscribe.core.idempotency.service import Answer, RequestKey, request_key, run_once
from cellscribe.modules.intake.rules import file_rules_service as service
from cellscribe.modules.intake.rules.file_rules_schemas import FileRules, FileRulesUpdate

router = APIRouter(tags=["settings"])


@router.get(
    "/file-rules",
    operation_id="getFileRules",
    response_model=FileRules,
    summary="Get the attachment rules",
    description=(
        "The types the gate lets through, their largest size and the fixed archive limits. The set has "
        "one version and the ETag carries it. Needs agent_settings.read."
    ),
)
async def get_file_rules(
    context: Annotated[WorkspaceContext, Depends(require(Capability.AGENT_SETTINGS_READ))],
    response: Response,
) -> FileRules:
    found = await service.read_rules(context)
    response.headers["ETag"] = etag(found.version)
    return found


@router.put(
    "/file-rules",
    operation_id="replaceFileRules",
    response_model=FileRules,
    summary="Replace the attachment rules",
    description=(
        "The types sent are written as one set under one If-Match; the rest keep their rules. Without "
        "If-Match 428, with an old one 412. Needs agent_settings.manage and a fresh check."
    ),
)
async def replace_file_rules(
    context: Annotated[
        WorkspaceContext, Depends(require(Capability.AGENT_SETTINGS_MANAGE, fresh_check=True))
    ],
    body: FileRulesUpdate,
    expected: Annotated[IfMatch, Depends(if_match)],
    asked: Annotated[RequestKey, Depends(request_key)],
) -> JSONResponse:
    async def work(session: AsyncSession) -> Answer:
        return await service.replace_rules(session, context, body, expected)

    return await run_once(context, asked, work)


# The file rules' two routes for J10.
