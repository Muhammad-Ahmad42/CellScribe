from cellscribe.core.authz.capabilities import Capability

SUPPORT_READ_CAPABILITIES = frozenset(
    {
        Capability.JOBS_READ,
        Capability.SOURCES_READ,
        Capability.LOADS_READ,
        Capability.KPIS_READ,
        Capability.GROUPS_READ,
        Capability.CELLS_READ,
        Capability.ISSUES_READ,
        Capability.ANALYSES_READ,
        Capability.FAULT_SIGNATURES_READ,
        Capability.SETTINGS_READ,
        Capability.SERVICE_HEALTH_READ,
    }
)


def is_open_to_support(capability: Capability) -> bool:
    return capability in SUPPORT_READ_CAPABILITIES


# The support allowlist (proposed): the read capabilities support may use with a grant; the rest is 404.
