from collections.abc import Awaitable, Callable
from contextlib import AbstractAsyncContextManager
from dataclasses import dataclass
from typing import Annotated
from uuid import UUID

from fastapi import Depends, Path, Request
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from cellscribe.core.access.checks import check_capability, check_release
from cellscribe.core.access.membership import FlagOverrides, read_membership
from cellscribe.core.access.runtime import runtime_of
from cellscribe.core.access.signed_in import SignedIn, signed_in
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.authz.fresh_check import require_fresh_check
from cellscribe.core.authz.registry import (
    fresh_check_minutes,
    is_organisation_capability,
    workspace_capabilities,
)
from cellscribe.core.authz.roles import Role
from cellscribe.core.problems import NOT_FOUND, ProblemError
from cellscribe.core.releases import FlagName
from cellscribe.core.tenancy import open_transaction


@dataclass(frozen=True)
class WorkspaceContext:
    workspace_id: UUID
    organisation_id: UUID
    role: Role
    capabilities: frozenset[Capability]
    overrides: FlagOverrides
    caller: SignedIn
    sessions: async_sessionmaker[AsyncSession]

    @property
    def user_id(self) -> UUID:
        return self.caller.user_id

    def transaction(self) -> AbstractAsyncContextManager[AsyncSession]:
        return open_transaction(self.sessions, workspace_id=self.workspace_id, user_id=self.user_id)


async def workspace_context(
    request: Request,
    ws: Annotated[UUID, Path(description="The workspace's ID.")],
    caller: Annotated[SignedIn, Depends(signed_in)],
) -> WorkspaceContext:
    sessions = runtime_of(request).sessions
    found = await read_membership(sessions, caller.user_id, ws)
    if found is None:
        raise ProblemError(NOT_FOUND)
    return WorkspaceContext(
        workspace_id=ws,
        organisation_id=found.organisation_id,
        role=found.role,
        capabilities=workspace_capabilities(found.role),
        overrides=found.overrides,
        caller=caller,
        sessions=sessions,
    )


def require(
    capability: Capability, *, release: FlagName | None = None, fresh_check: bool = False
) -> Callable[..., Awaitable[WorkspaceContext]]:
    if is_organisation_capability(capability):
        raise ValueError(f"{capability} is an organisation capability")
    minutes = fresh_check_minutes(capability) if fresh_check else None

    async def dependency(
        request: Request, context: Annotated[WorkspaceContext, Depends(workspace_context)]
    ) -> WorkspaceContext:
        check_release(release, context.overrides)
        check_capability(capability, context.capabilities)
        if minutes is not None:
            runtime = runtime_of(request)
            claims = context.caller.claims
            require_fresh_check(claims, minutes, runtime.identity.mfa_acr_values, runtime.clock())
        return context

    return dependency


# Workspace routes: membership read under the user only (404 if none), then release, capability, fresh check.
