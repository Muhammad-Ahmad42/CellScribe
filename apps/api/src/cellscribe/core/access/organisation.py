from collections.abc import Awaitable, Callable
from dataclasses import dataclass
from typing import Annotated
from uuid import UUID

from fastapi import Depends, Path, Request

from cellscribe.core.access.checks import check_capability, check_release
from cellscribe.core.access.membership import FlagOverrides, read_organisation
from cellscribe.core.access.runtime import runtime_of
from cellscribe.core.access.signed_in import SignedIn, signed_in
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.authz.fresh_check import require_fresh_check
from cellscribe.core.authz.registry import (
    fresh_check_minutes,
    is_organisation_capability,
    organisation_capabilities,
)
from cellscribe.core.problems import NOT_FOUND, ProblemError
from cellscribe.core.releases import FlagName


@dataclass(frozen=True)
class OrganisationContext:
    organisation_id: UUID
    is_admin: bool
    capabilities: frozenset[Capability]
    overrides: FlagOverrides
    caller: SignedIn


async def organisation_context(
    request: Request,
    org: Annotated[UUID, Path(description="The organisation's ID.")],
    caller: Annotated[SignedIn, Depends(signed_in)],
) -> OrganisationContext:
    found = await read_organisation(runtime_of(request).sessions, caller.user_id, org)
    if not (found.is_admin or found.in_organisation):
        raise ProblemError(NOT_FOUND)
    held = organisation_capabilities(is_admin=found.is_admin, in_organisation=found.in_organisation)
    return OrganisationContext(org, found.is_admin, held, found.overrides, caller)


def require_organisation(
    capability: Capability, *, release: FlagName | None = None, fresh_check: bool = False
) -> Callable[..., Awaitable[OrganisationContext]]:
    if not is_organisation_capability(capability):
        raise ValueError(f"{capability} is a workspace capability")
    minutes = fresh_check_minutes(capability) if fresh_check else None

    async def dependency(
        request: Request, context: Annotated[OrganisationContext, Depends(organisation_context)]
    ) -> OrganisationContext:
        check_release(release, context.overrides)
        check_capability(capability, context.capabilities)
        if minutes is not None:
            runtime = runtime_of(request)
            claims = context.caller.claims
            require_fresh_check(claims, minutes, runtime.identity.mfa_acr_values, runtime.clock())
        return context

    return dependency


# Organisation routes: admin or member standing from the definer helpers (404 if neither), then the checks.
