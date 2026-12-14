from collections.abc import Sequence
from contextlib import AbstractAsyncContextManager
from dataclasses import dataclass
from typing import Annotated
from uuid import UUID

from fastapi import Depends, Path, Request
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from cellscribe.core.access.checks import check_any_capability, check_release
from cellscribe.core.access.declared import RouteCheck, declare
from cellscribe.core.access.membership import FlagOverrides, read_organisation
from cellscribe.core.access.runtime import runtime_of
from cellscribe.core.access.signed_in import SignedIn, signed_in
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.authz.registry import is_organisation_capability, organisation_capabilities
from cellscribe.core.problems import NOT_FOUND, ProblemError
from cellscribe.core.releases import FlagName
from cellscribe.core.tenancy import open_transaction


@dataclass(frozen=True)
class OrganisationContext:
    organisation_id: UUID
    is_admin: bool
    capabilities: frozenset[Capability]
    overrides: FlagOverrides
    caller: SignedIn
    sessions: async_sessionmaker[AsyncSession]

    @property
    def user_id(self) -> UUID:
        return self.caller.user_id

    def transaction(self) -> AbstractAsyncContextManager[AsyncSession]:
        return open_transaction(self.sessions, workspace_id=None, user_id=self.user_id)


async def organisation_context(
    request: Request,
    org: Annotated[UUID, Path(alias="organisationId", description="The organisation's ID.")],
    caller: Annotated[SignedIn, Depends(signed_in)],
) -> OrganisationContext:
    sessions = runtime_of(request).sessions
    found = await read_organisation(sessions, caller.user_id, org)
    if not (found.is_admin or found.in_organisation):
        raise ProblemError(NOT_FOUND)
    held = organisation_capabilities(is_admin=found.is_admin, in_organisation=found.in_organisation)
    return OrganisationContext(org, found.is_admin, held, found.overrides, caller, sessions)


class OrganisationCheck(RouteCheck):
    async def __call__(
        self, request: Request, context: Annotated[OrganisationContext, Depends(organisation_context)]
    ) -> OrganisationContext:
        self.apply(request, context.overrides, context.capabilities, context.caller.claims)
        return context


def require_organisation(
    capability: Capability, *, release: FlagName | None = None, fresh_check: bool = False
) -> OrganisationCheck:
    if not is_organisation_capability(capability):
        raise ValueError(f"{capability} is a workspace capability")
    return OrganisationCheck(declare(capability, release, fresh_check))


class OrganisationAnyCheck(RouteCheck):
    def __init__(self, capabilities: Sequence[Capability], release: FlagName | None) -> None:
        super().__init__(declare(capabilities[0], release, False))
        self.capabilities = tuple(capabilities)

    async def __call__(
        self, context: Annotated[OrganisationContext, Depends(organisation_context)]
    ) -> OrganisationContext:
        check_release(self.declared.release, context.overrides)
        check_any_capability(self.capabilities, context.capabilities)
        return context


def require_any_organisation(
    *capabilities: Capability, release: FlagName | None = None
) -> OrganisationAnyCheck:
    if not capabilities or not all(is_organisation_capability(each) for each in capabilities):
        raise ValueError("any-of takes organisation capabilities")
    return OrganisationAnyCheck(capabilities, release)


# Organisation routes: admin or member standing from the definer helpers (404 if neither), then the checks.
