from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

PROVISION = text("SELECT core.provision_organisation(:name, :email)")
INVITE = text("SELECT core.invite_org_admin(:organisation, :email)")
MARK = text("SELECT core.set_support_user(:user, :marked)")


async def provision_organisation(session: AsyncSession, name: str, email: str) -> UUID:
    found = await session.scalar(PROVISION, {"name": name, "email": email})
    if not isinstance(found, UUID):
        raise TypeError("core.provision_organisation returned no organisation")
    return found


async def invite_organisation_admin(session: AsyncSession, organisation: UUID, email: str) -> UUID:
    found = await session.scalar(INVITE, {"organisation": organisation, "email": email})
    if not isinstance(found, UUID):
        raise TypeError("core.invite_org_admin returned no invitation")
    return found


async def mark_support(session: AsyncSession, user: UUID, marked: bool) -> bool:
    return bool(await session.scalar(MARK, {"user": user, "marked": marked}))


# The operator's four commands, each one definer call that also enqueues or audits what it must.
