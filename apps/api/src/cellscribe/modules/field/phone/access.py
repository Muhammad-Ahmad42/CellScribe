from typing import Annotated
from uuid import UUID

from fastapi import Depends, Header

from cellscribe.core.access.checks import check_capability
from cellscribe.core.access.device import DeviceCaller, DeviceMember, device_caller, device_member
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.problems import NOT_FOUND, ProblemError


async def phone_member(
    caller: Annotated[DeviceCaller, Depends(device_caller)],
    app_version: Annotated[
        str | None, Header(alias="X-App-Version", max_length=32, description="The field app's version.")
    ] = None,
) -> DeviceMember:
    return await device_member(caller, app_version or "")


def checked(member: DeviceMember, workspace_id: UUID, capability: Capability) -> None:
    if workspace_id != member.caller.workspace_id:
        raise ProblemError(NOT_FOUND)
    check_capability(capability, member.capabilities)


# The phone's gate on a call: the path's workspace is the token's, and the role holds the capability.
