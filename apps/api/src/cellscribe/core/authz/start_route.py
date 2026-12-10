from collections.abc import Collection, Mapping
from uuid import UUID

from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.releases import FlagName

HOME_CAPABILITIES = frozenset(
    {Capability.LOADS_READ, Capability.REPORTS_READ, Capability.APPROVALS_READ, Capability.ISSUES_READ}
)
FALLBACKS: tuple[tuple[FlagName, Capability, str], ...] = (
    (FlagName.FIELD, Capability.VISITS_READ, "/field-visits"),
)


def start_route(
    workspace_id: UUID, capabilities: Collection[Capability], flags: Mapping[FlagName, bool]
) -> str:
    home = f"/w/{workspace_id}"
    if HOME_CAPABILITIES.intersection(capabilities):
        return home
    for flag, capability, path in FALLBACKS:
        if flags.get(flag, False) and capability in capabilities:
            return home + path
    return home


# The start route per membership: Home when any of its parts is open, else the first open fallback, else Home.
