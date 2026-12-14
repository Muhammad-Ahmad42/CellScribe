from uuid import UUID

from fastapi import Request
from sqlalchemy import text

from cellscribe.core.access.runtime import runtime_of
from cellscribe.core.access.signed_in import SignedIn
from cellscribe.core.authz.fresh_check import has_second_factor
from cellscribe.core.problems import MFA_REQUIRED, NOT_FOUND, ProblemError
from cellscribe.core.tenancy import open_transaction

ACTIVE = text("SELECT core.support_active(:workspace)")
RECORD = text("SELECT audit.record('support.read', :target, CAST(:detail AS jsonb))")
MFA_DETAIL = "Support access needs a second factor on your sign-in."


async def support_read_standing(request: Request, workspace_id: UUID, caller: SignedIn) -> bool:
    runtime = runtime_of(request)
    sessions = runtime.support_sessions
    if sessions is None:
        return False
    async with open_transaction(sessions, workspace_id=workspace_id, user_id=caller.user_id) as session:
        if not await session.scalar(ACTIVE, {"workspace": workspace_id}):
            return False
        if request.method != "GET":
            raise ProblemError(NOT_FOUND)
        if not has_second_factor(caller.claims, runtime.identity.mfa_acr_values):
            raise ProblemError(MFA_REQUIRED, MFA_DETAIL)
        target = f"GET {request.url.path}"
        await session.execute(RECORD, {"target": target[:300], "detail": '{"via": "api"}'})
    return True


# The support read path (J21 §3.1): an active grant, a second factor, GET only, one audit row each.
