from collections.abc import Mapping
from enum import StrEnum
from typing import Literal

Locale = Literal["en"]
DEFAULT_LOCALE: Locale = "en"


class Role(StrEnum):
    ORGANISATION_ADMIN = "organisation_admin"
    WORKSPACE_ADMIN = "workspace_admin"
    MANAGER = "manager"
    REVIEWER = "reviewer"
    ENGINEER = "engineer"
    FIELD_ENGINEER = "field_engineer"
    CARE_AGENT = "care_agent"
    VIEWER = "viewer"


MEMBERSHIP_ROLES = frozenset(role for role in Role if role is not Role.ORGANISATION_ADMIN)

ROLE_CODES: Mapping[Role, str] = {
    Role.ORGANISATION_ADMIN: "OA",
    Role.WORKSPACE_ADMIN: "WA",
    Role.MANAGER: "MG",
    Role.REVIEWER: "RV",
    Role.ENGINEER: "EN",
    Role.FIELD_ENGINEER: "FE",
    Role.CARE_AGENT: "CA",
    Role.VIEWER: "VW",
}

ROLE_TEXT: Mapping[Locale, Mapping[Role, str]] = {
    "en": {
        Role.ORGANISATION_ADMIN: "Organisation admin",
        Role.WORKSPACE_ADMIN: "Workspace admin",
        Role.MANAGER: "Manager",
        Role.REVIEWER: "Reviewer",
        Role.ENGINEER: "Engineer",
        Role.FIELD_ENGINEER: "Field engineer",
        Role.CARE_AGENT: "Care agent",
        Role.VIEWER: "Viewer",
    }
}


def role_text(role: Role, locale: Locale = DEFAULT_LOCALE) -> str:
    return ROLE_TEXT[locale][role]


# The roles of 07b §4 in display order, their codes and their display text per locale (English for the MVP).
