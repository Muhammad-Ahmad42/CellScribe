from cellscribe.core.authz.roles import DEFAULT_LOCALE, MEMBERSHIP_ROLES, Role, role_text
from cellscribe.core.problems import VALIDATION, FieldError, ProblemError
from cellscribe.core.releases import FlagName, flag_default
from cellscribe.modules.admin.organisations.shared import RoleOption

NOT_OFFERED = "That role isn't offered in this workspace."


def offered_roles() -> list[Role]:
    field_on = flag_default(FlagName.FIELD)
    return [
        role for role in Role if role in MEMBERSHIP_ROLES and (role is not Role.FIELD_ENGINEER or field_on)
    ]


def role_options() -> list[RoleOption]:
    return [RoleOption(key=role.value, label=role_text(role, DEFAULT_LOCALE)) for role in offered_roles()]


def role_option(key: str) -> RoleOption:
    for role in offered_roles():
        if role.value == key:
            return RoleOption(key=role.value, label=role_text(role, DEFAULT_LOCALE))
    return RoleOption(key=key, label=key.replace("_", " ").capitalize())


def check_offered(key: str, pointer: str = "/role") -> None:
    if key not in {role.value for role in offered_roles()}:
        error = FieldError(pointer=pointer, detail=NOT_OFFERED, code="role_not_offered")
        raise ProblemError(VALIDATION, errors=[error])


# The workspace roles an administrator can give: every membership role, Field engineer only with its flag on.
