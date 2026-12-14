from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Path, Response
from fastapi.responses import JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.access.checks import role_list_text
from cellscribe.core.access.workspace import WorkspaceContext, require
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.authz.registry import required_roles_text
from cellscribe.core.etags import IfMatch, etag, if_match
from cellscribe.core.idempotency.service import Answer, RequestKey, request_key, run_once
from cellscribe.modules.agent import service, settings_update
from cellscribe.modules.agent.router_complaints import router as complaints_router
from cellscribe.modules.agent.router_emails import router as emails_router
from cellscribe.modules.agent.router_replies import router as replies_router
from cellscribe.modules.agent.schemas import AgentRunRerunAccepted, AgentSettings, AgentSettingsUpdate
from cellscribe.modules.agent.texts import CANNOT_EDIT

router = APIRouter(prefix="/v1/workspaces/{ws}", tags=["emails", "settings"])
router.include_router(emails_router)
router.include_router(replies_router)
router.include_router(complaints_router)
Rerunner = Annotated[WorkspaceContext, Depends(require(Capability.AGENT_RUNS_RERUN))]
SettingsReader = Annotated[WorkspaceContext, Depends(require(Capability.AGENT_SETTINGS_READ))]
Manager = Annotated[WorkspaceContext, Depends(require(Capability.AGENT_SETTINGS_MANAGE, fresh_check=True))]
Key = Annotated[RequestKey, Depends(request_key)]
RunId = Annotated[UUID, Path(alias="runId", description="The attempt to run again.")]


@router.post(
    "/agent-runs/{runId}/rerun",
    operation_id="rerunAgentRun",
    response_model=AgentRunRerunAccepted,
    status_code=202,
    summary="Run an email again from the start",
    description=(
        "Makes a new attempt that starts at classifying and queues its job. Allowed only when the run "
        "failed, needs attention or ended with nothing sent, else 409. Needs agent_runs.rerun."
    ),
)
async def rerun_agent_run(context: Rerunner, asked: Key, run_id: RunId) -> JSONResponse:
    async def work(session: AsyncSession) -> Answer:
        return Answer(202, await service.rerun(session, run_id))

    return await run_once(context, asked, work)


@router.get(
    "/agent-settings",
    operation_id="getAgentSettings",
    response_model=AgentSettings,
    summary="Get the email agent's settings",
    description="The level, floor and release rules; the version is the ETag. Needs agent_settings.read.",
)
async def get_agent_settings(context: SettingsReader, response: Response) -> AgentSettings:
    can_edit = Capability.AGENT_SETTINGS_MANAGE in context.capabilities
    roles = list(required_roles_text(Capability.AGENT_SETTINGS_MANAGE))
    async with context.transaction() as session:
        found = await service.read_settings(
            session, can_edit, roles, f"{role_list_text(tuple(roles))}: {CANNOT_EDIT}"
        )
    response.headers["ETag"] = etag(found.version)
    return found


@router.patch(
    "/agent-settings",
    operation_id="updateAgentSettings",
    response_model=AgentSettings,
    summary="Change the email agent's settings",
    description=(
        "The changed fields only, with If-Match. Answers 422 for a rule that can't change, a level that "
        "isn't available and a list that isn't offered. Needs agent_settings.manage and a fresh check."
    ),
)
async def update_agent_settings(
    context: Manager, asked: Key, body: AgentSettingsUpdate, expected: Annotated[IfMatch, Depends(if_match)]
) -> JSONResponse:
    async def work(session: AsyncSession) -> Answer:
        await settings_update.apply(session, body, expected)
        found = await read_after(context, session)
        return Answer(200, found, {"ETag": etag(found.version)})

    return await run_once(context, asked, work)


async def read_after(context: WorkspaceContext, session: AsyncSession) -> AgentSettings:
    roles = list(required_roles_text(Capability.AGENT_SETTINGS_MANAGE))
    return await service.read_settings(session, True, roles, "")


# The agent's routes: run an email again (202) and read the agent's settings.
