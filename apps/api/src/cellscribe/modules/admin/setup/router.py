from typing import Annotated

from fastapi import APIRouter, Depends, Path, Response

from cellscribe.core.access.workspace import WorkspaceContext, require
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.etags import IfMatch, if_match
from cellscribe.modules.admin.setup import service
from cellscribe.modules.admin.setup.schemas import Setup, SetupStepUpdate

router = APIRouter(prefix="/v1/workspaces/{ws}/setup", tags=["setup"])
Manager = Annotated[WorkspaceContext, Depends(require(Capability.SETTINGS_MANAGE))]


@router.get(
    "",
    operation_id="getSetup",
    response_model=Setup,
    summary="Get a workspace's setup steps and what now runs",
    description=(
        "One read for both setup pages, composed from the owning modules, each part within 2 seconds. "
        "A part that could not be read is named in partial. The ETag carries the version of the skips. "
        "Needs settings.manage."
    ),
)
async def get_setup(context: Manager, response: Response) -> Setup:
    found = await service.read_setup(context)
    response.headers["ETag"] = service.tag(found)
    return found


@router.patch(
    "/steps/{stepKey}",
    operation_id="updateSetupStep",
    response_model=Setup,
    summary="Skip an optional setup step or undo the skip",
    description=(
        "The answer is the whole setup. A required step answers 422 on /skipped; an unknown step 404. "
        "Without If-Match 428, with an old one 412. Needs settings.manage."
    ),
)
async def update_step(
    context: Manager,
    step_key: Annotated[str, Path(alias="stepKey", description="The step's key.")],
    body: SetupStepUpdate,
    expected: Annotated[IfMatch, Depends(if_match)],
    response: Response,
) -> Setup:
    found = await service.update_step(context, step_key, body, expected)
    response.headers["ETag"] = service.tag(found)
    return found


# B5 and B7's two routes: the setup read and the skip of an optional step.
