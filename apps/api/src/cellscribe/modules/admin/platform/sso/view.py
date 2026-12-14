import os
from uuid import UUID

from cellscribe.core.authz.roles import MEMBERSHIP_ROLES, Role, role_text
from cellscribe.core.problems import UNAVAILABLE, ProblemError
from cellscribe.modules.admin.organisations.shared import RoleOption, WorkspaceRef
from cellscribe.modules.admin.platform.sso.schemas import SsoMapping, SsoSettings, SsoTest
from cellscribe.modules.admin.platform.sso.store import SsoRecord

ISSUER_VARIABLE = "CELLSCRIBE_OIDC_ISSUER"
ROLE_ORDER = [role for role in Role if role in MEMBERSHIP_ROLES]


def redirect_url(organisation_id: UUID) -> str:
    issuer = os.environ.get(ISSUER_VARIABLE, "").strip().rstrip("/")
    if not issuer:
        raise ProblemError(UNAVAILABLE, headers={"Retry-After": "30"})
    return f"{issuer}/broker/org-{organisation_id}/endpoint"


def role_options() -> list[RoleOption]:
    return [RoleOption(key=role.value, label=role_text(role)) for role in ROLE_ORDER]


def shown_test(record: SsoRecord) -> SsoTest | None:
    found = record.last_test
    if found is None or found.fingerprint != record.fingerprint:
        return None
    return SsoTest(
        result="passed" if found.result == "passed" else "failed",
        tested_at=found.tested_at,
        reason=found.reason,
        group_count=found.group_count,
    )


def settings_view(organisation_id: UUID, record: SsoRecord, workspaces: list[WorkspaceRef]) -> SsoSettings:
    names = {each.id: each for each in workspaces}
    mappings = [
        SsoMapping(
            group=each.group,
            role=RoleOption(key=each.role, label=role_text(Role(each.role))),
            workspace=names[each.workspace_id],
        )
        for each in record.mappings
        if each.workspace_id in names
    ]
    return SsoSettings(
        enabled=record.enabled,
        protocol="saml" if record.protocol == "saml" else "oidc",
        provider_url=record.provider_url,
        client_id=record.client_id,
        secret_set=record.sealed_secret is not None,
        redirect_url=redirect_url(organisation_id),
        domains=list(record.domains),
        mappings=mappings,
        role_options=role_options(),
        workspace_options=workspaces,
        last_test=shown_test(record),
        version=record.version,
    )


# J5's read model: the saved record shown with its role and workspace words, never the secret.
