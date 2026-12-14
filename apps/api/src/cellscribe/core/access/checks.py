from collections.abc import Collection, Sequence

from cellscribe.core.access.membership import FlagOverrides
from cellscribe.core.authz.capabilities import Capability
from cellscribe.core.authz.registry import required_roles_text
from cellscribe.core.authz.roles import DEFAULT_LOCALE, Locale
from cellscribe.core.problems import FORBIDDEN, NOT_FOUND, ProblemError, ProblemExtras
from cellscribe.core.releases import FLAGS, FlagName, flag_default


def flag_is_on(name: FlagName, overrides: FlagOverrides) -> bool:
    scoped = overrides.organisation if FLAGS[name].scope == "organisation" else overrides.workspace
    return scoped.get(name.value, flag_default(name))


def check_release(name: FlagName | None, overrides: FlagOverrides) -> None:
    if name is not None and not flag_is_on(name, overrides):
        raise ProblemError(NOT_FOUND)


def role_list_text(roles: tuple[str, ...]) -> str:
    if len(roles) <= 1:
        return "".join(roles)
    return ", ".join(roles[:-1]) + " or " + roles[-1]


def check_capability(
    capability: Capability, held: Collection[Capability], locale: Locale = DEFAULT_LOCALE
) -> None:
    if capability in held:
        return
    roles = required_roles_text(capability, locale)
    raise ProblemError(
        FORBIDDEN,
        f"This needs the {role_list_text(roles)} role.",
        extras=ProblemExtras(required_roles=roles),
    )


def check_any_capability(
    capabilities: Sequence[Capability], held: Collection[Capability], locale: Locale = DEFAULT_LOCALE
) -> None:
    if any(capability in held for capability in capabilities):
        return
    names: list[str] = []
    for capability in capabilities:
        names.extend(name for name in required_roles_text(capability, locale) if name not in names)
    raise ProblemError(
        FORBIDDEN,
        f"This needs the {role_list_text(tuple(names))} role.",
        extras=ProblemExtras(required_roles=tuple(names)),
    )


# The declared checks of a route: its release flag (404 when off) and its capability (403 naming the roles).
