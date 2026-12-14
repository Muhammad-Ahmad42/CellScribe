from collections.abc import Collection
from dataclasses import dataclass

from fastapi import Request

from cellscribe.core.access.checks import check_capability, check_release
from cellscribe.core.access.membership import FlagOverrides
from cellscribe.core.access.runtime import runtime_of
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.authz.fresh_check import require_fresh_check
from cellscribe.core.authz.registry import fresh_check_minutes
from cellscribe.core.identity.claims import IdentityClaims
from cellscribe.core.releases import FlagName


@dataclass(frozen=True)
class DeclaredCheck:
    capability: Capability
    release: FlagName | None
    fresh_minutes: int | None


def declare(capability: Capability, release: FlagName | None, fresh_check: bool) -> DeclaredCheck:
    minutes = fresh_check_minutes(capability) if fresh_check else None
    return DeclaredCheck(capability, release, minutes)


class RouteCheck:
    def __init__(self, declared: DeclaredCheck) -> None:
        self.declared = declared

    def apply(
        self,
        request: Request,
        overrides: FlagOverrides,
        held: Collection[Capability],
        claims: IdentityClaims,
    ) -> None:
        declared = self.declared
        check_release(declared.release, overrides)
        check_capability(declared.capability, held)
        if declared.fresh_minutes is not None:
            runtime = runtime_of(request)
            levels = runtime.identity.mfa_acr_values
            require_fresh_check(claims, declared.fresh_minutes, levels, runtime.clock())


# What a route declares (capability, release, fresh-check window) and the checks it runs, in that order.
