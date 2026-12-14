from typing import Annotated
from uuid import UUID

from fastapi import Depends, Request
from pydantic import BaseModel, ConfigDict
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from cellscribe.core.access.runtime import runtime_of
from cellscribe.core.identity.bearer import verified_claims
from cellscribe.core.identity.claims import IdentityClaims
from cellscribe.core.identity.invitation_trust import may_accept_invitation_by_email
from cellscribe.core.identity.settings import IdentitySettings
from cellscribe.core.tenancy import open_transaction

USER_FOR_SUBJECT = text("SELECT core.user_id_for_subject(:issuer, :subject, :email, :verified, :name)")


class SignedIn(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")

    user_id: UUID
    claims: IdentityClaims


def subject_values(claims: IdentityClaims, settings: IdentitySettings) -> dict[str, object]:
    return {
        "issuer": claims.issuer,
        "subject": claims.subject,
        "email": claims.email,
        "verified": may_accept_invitation_by_email(claims, settings),
        "name": claims.name,
    }


async def user_id_for(
    sessions: async_sessionmaker[AsyncSession], claims: IdentityClaims, settings: IdentitySettings
) -> UUID:
    values = subject_values(claims, settings)
    async with open_transaction(sessions, workspace_id=None, user_id=None) as session:
        found = await session.scalar(USER_FOR_SUBJECT, values)
    if not isinstance(found, UUID):
        raise TypeError("core.user_id_for_subject returned no user")
    return found


async def identity(request: Request) -> IdentityClaims:
    runtime = runtime_of(request)
    return await verified_claims(runtime.verifier, request.headers.get("authorization"))


async def signed_in(request: Request, claims: Annotated[IdentityClaims, Depends(identity)]) -> SignedIn:
    runtime = runtime_of(request)
    return SignedIn(user_id=await user_id_for(runtime.sessions, claims, runtime.identity), claims=claims)


# The first two request steps: a verified token, then its user, made on first sign-in in a short transaction.
