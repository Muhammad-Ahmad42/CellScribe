from functools import lru_cache

from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.authz.grants import GRANTS
from cellscribe.core.authz.registry import is_released
from cellscribe.core.authz.roles import DEFAULT_LOCALE, Role, role_text
from cellscribe.modules.admin.roles.schemas import (
    AccessCell,
    PermissionGroup,
    PermissionRow,
    RoleSummary,
    RoleTable,
)


def words(name: str) -> str:
    return name.replace(".", " ").replace("_", " ").capitalize()


def released() -> list[Capability]:
    return [capability for capability in Capability if is_released(capability)]


def roles_shown(capabilities: list[Capability]) -> list[Role]:
    return [role for role in Role if any(role in GRANTS[each].roles for each in capabilities)]


def group_labels(capabilities: list[Capability]) -> dict[str, list[Capability]]:
    groups: dict[str, list[Capability]] = {}
    for capability in capabilities:
        groups.setdefault(words(capability.value.split(".")[0]), []).append(capability)
    return groups


def summary(role: Role, groups: dict[str, list[Capability]]) -> RoleSummary:
    allowed = [name for name, rows in groups.items() if any(role in GRANTS[c].roles for c in rows)]
    none = [name for name, rows in groups.items() if not any(role in GRANTS[c].roles for c in rows)]
    return RoleSummary(
        key=role.value,
        label=role_text(role, DEFAULT_LOCALE),
        scope="organisation" if role is Role.ORGANISATION_ADMIN else "workspace",
        can=("Works with " + ", ".join(allowed[:4]).lower()) if allowed else "Nothing yet",
        cannot=("No access to " + ", ".join(none[:4]).lower()) if none else "Nothing is withheld",
    )


def cells_for(capability: Capability, roles: list[Role]) -> list[AccessCell]:
    return [
        AccessCell(access="allowed" if role in GRANTS[capability].roles else "none", limit_label=None)
        for role in roles
    ]


@lru_cache(maxsize=1)
def role_table() -> RoleTable:
    capabilities = released()
    roles = roles_shown(capabilities)
    groups = group_labels(capabilities)
    return RoleTable(
        roles=[summary(role, groups) for role in roles],
        groups=[
            PermissionGroup(
                label=name,
                rows=[
                    PermissionRow(
                        capability=c,
                        label=words(c.value),
                        cells=[
                            AccessCell(
                                access="allowed" if role in GRANTS[c].roles else "none", limit_label=None
                            )
                            for role in roles
                        ],
                    )
                    for c in rows
                ],
            )
            for name, rows in groups.items()
        ],
        integration_keys=None,
    )


# J4's table worked out from the capability registry: which role holds which released capability.
