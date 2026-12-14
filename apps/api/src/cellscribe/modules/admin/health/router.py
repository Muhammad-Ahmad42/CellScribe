from typing import Annotated

from fastapi import APIRouter, Depends, Request

from cellscribe.core.access.workspace import WorkspaceContext, require
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.jobs.registry import JobRegistry
from cellscribe.core.problems import UNAVAILABLE, ProblemError
from cellscribe.modules.admin.health import service
from cellscribe.modules.admin.health.schemas import ServiceHealth

router = APIRouter(prefix="/v1/workspaces/{ws}", tags=["settings"])


def registry_of(request: Request) -> JobRegistry:
    found = getattr(request.app.state, "jobs", None)
    if not isinstance(found, JobRegistry):
        raise ProblemError(UNAVAILABLE)
    return found


@router.get(
    "/service-health",
    operation_id="getServiceHealth",
    response_model=ServiceHealth,
    summary="Get the workspace's service health",
    description=(
        "The mailbox, the daily reports, the queue, data health and AI spend, with the active alerts. A "
        "part that fails or takes over 2 seconds is unavailable and the rest still answer. Needs "
        "service_health.read."
    ),
)
async def get_service_health(
    request: Request,
    context: Annotated[WorkspaceContext, Depends(require(Capability.SERVICE_HEALTH_READ))],
) -> ServiceHealth:
    return await service.service_health(context, registry_of(request), request)


# The service health route for J21.
