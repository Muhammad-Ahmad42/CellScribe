from collections.abc import Mapping
from typing import Any

from sqlalchemy.ext.asyncio import AsyncSession

from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.authz.registry import roles_allowing
from cellscribe.core.authz.roles import Role
from cellscribe.modules.delivery.sending import outbound


async def holders(session: AsyncSession, capability: Capability) -> list[Mapping[str, Any]]:
    allowed = {role.value for role in roles_allowing(capability)}
    return [each for each in await outbound.members(session) if each["role"] in allowed]


async def admins(session: AsyncSession) -> list[Mapping[str, Any]]:
    return [each for each in await outbound.members(session) if each["role"] == Role.WORKSPACE_ADMIN.value]


# Who a notification reaches: the members whose role holds a capability, or the workspace admins.
