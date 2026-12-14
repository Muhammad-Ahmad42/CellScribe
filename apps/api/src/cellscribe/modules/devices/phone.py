from datetime import UTC, datetime

from cellscribe.core.access.device import DEVICE_REVOKED, DeviceCaller, DeviceMember
from cellscribe.core.access.field_app import FieldApp
from cellscribe.core.identity.bearer import CHALLENGE
from cellscribe.core.identity.settings import IdentitySettings
from cellscribe.core.problems import NOT_FOUND, ProblemError
from cellscribe.core.workspace_basics import workspace_basics
from cellscribe.modules.devices import repository
from cellscribe.modules.devices.schemas import DevicePerson, DeviceSession, DeviceWorkspace, FieldConfig


def field_config(app: FieldApp, identity: IdentitySettings) -> FieldConfig:
    return FieldConfig(
        server_name=app.server_name,
        issuer=identity.issuer,
        client_id=app.client_id,
        min_app_version=app.min_app_version,
    )


async def device_session(member: DeviceMember) -> DeviceSession:
    caller = member.caller
    async with caller.transaction() as session:
        names = await repository.member_names(session)
        model = await repository.device_model(session, caller.device_id)
        name = await repository.workspace_name(session)
        basics = await workspace_basics(session)
    person = names.get(caller.user_id)
    if model is None or name is None or person is None:
        raise ProblemError(NOT_FOUND)
    return DeviceSession(
        device_id=caller.device_id,
        person=DevicePerson(id=caller.user_id, name=person, role=member.role.value),
        workspace=DeviceWorkspace(id=caller.workspace_id, name=name, zone=basics.time_zone),
        device_name=model,
        capabilities=sorted(capability.value for capability in member.capabilities),
        flags=sorted(flag.value for flag in member.flags),
        min_app_version=member.app.min_app_version,
        server_time=datetime.now(UTC).replace(microsecond=0),
    )


async def sign_out(caller: DeviceCaller) -> None:
    async with caller.transaction() as session:
        if not await repository.revoke(session, caller.device_id, "sign_out"):
            raise ProblemError(DEVICE_REVOKED, headers=CHALLENGE)


# The phone's own calls: the public field config, the device session and sign-out, which revokes the token.
