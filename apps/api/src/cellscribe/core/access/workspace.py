from contextlib import AbstractAsyncContextManager
from dataclasses import dataclass
from typing import Annotated
from uuid import UUID

from fastapi import Depends, Path, Request
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from cellscribe.core.access.checks import check_capability, check_release
from cellscribe.core.access.declared import RouteCheck, declare
from cellscribe.core.access.membership import FlagOverrides, read_membership, read_organisation
from cellscribe.core.access.runtime import runtime_of
from cellscribe.core.access.signed_in import SignedIn, signed_in
from cellscribe.core.access.support import support_read_standing
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.authz.registry import (
    is_organisation_capability,
    organisation_capabilities,
    workspace_capabilities,
)
from cellscribe.core.authz.roles import Role
from cellscribe.core.authz.support import SUPPORT_READ_CAPABILITIES, is_open_to_support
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
    support: bool = False

    @property
    def user_id(self) -> UUID:
        return self.caller.user_id

    def transaction(self) -> AbstractAsyncContextManager[AsyncSession]:
        return open_transaction(self.sessions, workspace_id=self.workspace_id, user_id=self.user_id)


async def support_aware_context(
    request: Request,
    ws: Annotated[UUID, Path(description="The workspace's ID.")],
    caller: Annotated[SignedIn, Depends(signed_in)],
) -> WorkspaceContext:
    runtime = runtime_of(request)
    found = await read_membership(runtime.sessions, caller.user_id, ws)
    if found is None:
        return await support_context(request, ws, caller)
    return WorkspaceContext(
        workspace_id=ws,
        organisation_id=found.organisation_id,
        role=found.role,
        capabilities=workspace_capabilities(found.role),
        overrides=found.overrides,
        caller=caller,
        sessions=runtime.sessions,
    )


async def workspace_context(
    context: Annotated[WorkspaceContext, Depends(support_aware_context)],
) -> WorkspaceContext:
    if context.support:
        raise ProblemError(NOT_FOUND)
    return context


async def support_context(request: Request, ws: UUID, caller: SignedIn) -> WorkspaceContext:
    sessions = runtime_of(request).support_sessions
    if sessions is None or not await support_read_standing(request, ws, caller):
        raise ProblemError(NOT_FOUND)
    return WorkspaceContext(
        workspace_id=ws,
        organisation_id=UUID(int=0),
        role=Role.VIEWER,
        capabilities=SUPPORT_READ_CAPABILITIES,
        overrides=FlagOverrides(),
        caller=caller,
        sessions=sessions,
        support=True,
    )


class WorkspaceCheck(RouteCheck):
    async def __call__(
        self, request: Request, context: Annotated[WorkspaceContext, Depends(support_aware_context)]
    ) -> WorkspaceContext:
        if context.support and not is_open_to_support(self.declared.capability):
            raise ProblemError(NOT_FOUND)
        self.apply(request, context.overrides, context.capabilities, context.caller.claims)
        return context


def require(
    capability: Capability, *, release: FlagName | None = None, fresh_check: bool = False
) -> WorkspaceCheck:
    if is_organisation_capability(capability):
        raise ValueError(f"{capability} is an organisation capability")
    return WorkspaceCheck(declare(capability, release, fresh_check))


class MemberWithOrganisationCheck(RouteCheck):
    async def __call__(
        self, context: Annotated[WorkspaceContext, Depends(workspace_context)]
    ) -> WorkspaceContext:
        check_release(self.declared.release, context.overrides)
        found = await read_organisation(context.sessions, context.user_id, context.organisation_id)
        held = organisation_capabilities(is_admin=found.is_admin, in_organisation=found.in_organisation)
        check_capability(self.declared.capability, held)
        return context


def require_with_organisation(
    capability: Capability, *, release: FlagName | None = None
) -> MemberWithOrganisationCheck:
    if not is_organisation_capability(capability):
        raise ValueError(f"{capability} is a workspace capability")
    return MemberWithOrganisationCheck(declare(capability, release, False))


# Workspace routes: membership read under the user only (404 if none), then release, capability, fresh check.
