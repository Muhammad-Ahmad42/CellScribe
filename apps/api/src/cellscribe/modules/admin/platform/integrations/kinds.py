from dataclasses import dataclass

from cellscribe.modules.admin.platform.integrations.schemas import (
    Category,
    IntegrationField,
    IntegrationKindOption,
    Kind,
)


@dataclass(frozen=True)
class KindSpec:
    kind: Kind
    stored: str
    category: Category
    label: str
    fields: tuple[IntegrationField, ...]


def field(key: str, label: str, secret: bool = False) -> IntegrationField:
    return IntegrationField.model_validate({"key": key, "label": label, "secret": secret})


SPECS = (
    KindSpec(
        "servicenow",
        "servicenow",
        "ticketing",
        "ServiceNow",
        (
            field("address", "Instance address"),
            field("client_id", "Client ID"),
            field("secret", "Client secret", True),
        ),
    ),
    KindSpec(
        "jira_service_management",
        "jira",
        "ticketing",
        "Jira Service Management",
        (
            field("address", "Site address"),
            field("account", "Account email"),
            field("secret", "API token", True),
        ),
    ),
    KindSpec(
        "microsoft_teams",
        "teams",
        "chat",
        "Microsoft Teams",
        (
            field("account", "Tenant"),
            field("client_id", "Client ID"),
            field("channel", "Channel"),
            field("secret", "Client secret", True),
        ),
    ),
    KindSpec(
        "slack",
        "slack",
        "chat",
        "Slack",
        (field("channel", "Channel"), field("secret", "Bot token", True)),
    ),
)
BY_KIND = {spec.kind: spec for spec in SPECS}
BY_STORED = {spec.stored: spec for spec in SPECS}


def options() -> list[IntegrationKindOption]:
    return [
        IntegrationKindOption(kind=s.kind, category=s.category, label=s.label, fields=list(s.fields))
        for s in SPECS
    ]


# The kinds a connection may take, the words and fields of each form, and the stored name of each kind.
