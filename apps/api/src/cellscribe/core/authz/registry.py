from collections.abc import Mapping

from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.authz.grants import GRANTS
from cellscribe.core.authz.roles import DEFAULT_LOCALE, Locale, Role, role_text
from cellscribe.core.releases import RELEASE_TIER, Release, is_in_release

ORGANISATION_CAPABILITIES = frozenset(
    {
        Capability.ORGANISATIONS_MANAGE,
        Capability.WORKSPACES_READ,
        Capability.WORKSPACES_MANAGE,
        Capability.USERS_MANAGE,
        Capability.MEMBERS_MANAGE,
        Capability.ROLES_READ,
        Capability.SSO_MANAGE,
        Capability.USAGE_READ,
        Capability.BILLING_MANAGE,
        Capability.LICENCE_READ,
        Capability.LICENCE_MANAGE,
        Capability.DEPLOYMENTS_READ,
    }
)
IN_ORGANISATION_CAPABILITIES = frozenset({Capability.ROLES_READ})
EARLY_RELEASED = frozenset({Capability.DEVICES_ENROLL, Capability.DEVICES_READ, Capability.DEVICES_MANAGE})

FRESH_CHECK_MINUTES: Mapping[Capability, int] = {
    Capability.USERS_MANAGE: 10,
    Capability.MEMBERS_MANAGE: 10,
    Capability.SSO_MANAGE: 10,
    Capability.API_KEYS_MANAGE: 10,
    Capability.INTEGRATIONS_MANAGE: 10,
    Capability.AGENT_SETTINGS_MANAGE: 10,
    Capability.SUPPORT_GRANTS_MANAGE: 5,
}


def is_organisation_capability(capability: Capability) -> bool:
    return capability in ORGANISATION_CAPABILITIES


def is_released(capability: Capability, tier: Release = RELEASE_TIER) -> bool:
    return capability in EARLY_RELEASED or is_in_release(GRANTS[capability].release, tier)


def workspace_capabilities(role: Role, tier: Release = RELEASE_TIER) -> frozenset[Capability]:
    return frozenset(
        capability
        for capability, grant in GRANTS.items()
        if not is_organisation_capability(capability)
        and role in grant.roles
        and is_released(capability, tier)
    )


def organisation_capabilities(
    *, is_admin: bool, in_organisation: bool, tier: Release = RELEASE_TIER
) -> frozenset[Capability]:
    held = {
        capability
        for capability in ORGANISATION_CAPABILITIES
        if is_admin and Role.ORGANISATION_ADMIN in GRANTS[capability].roles
    }
    if in_organisation or is_admin:
        held |= IN_ORGANISATION_CAPABILITIES
    return frozenset(capability for capability in held if is_released(capability, tier))


def roles_allowing(capability: Capability) -> list[Role]:
    return [role for role in Role if role in GRANTS[capability].roles]


def required_roles_text(capability: Capability, locale: Locale = DEFAULT_LOCALE) -> tuple[str, ...]:
    return tuple(role_text(role, locale) for role in roles_allowing(capability))


def fresh_check_minutes(capability: Capability) -> int:
    minutes = FRESH_CHECK_MINUTES.get(capability)
    if minutes is None:
        raise KeyError(f"{capability} has no fresh-check window in the registry")
    return minutes


# Turns a role or organisation admin into capabilities, names the roles that allow one, marks fresh checks.
