import hashlib
import secrets
from uuid import UUID

from cellscribe.core.ids import uuid7
from cellscribe.tests.integration.harness import Admin


def organisation(admin: Admin) -> UUID:
    found = uuid7()
    admin.execute("INSERT INTO core.organisation (id, name) VALUES (%s, %s)", (found, f"Org {found}"))
    return found


def workspace(admin: Admin, organisation_id: UUID) -> UUID:
    found = uuid7()
    admin.execute(
        "INSERT INTO core.workspace (id, organisation_id, name, data_region) VALUES (%s, %s, %s, 'eu')",
        (found, organisation_id, f"Workspace {found}"),
    )
    return found


def user(admin: Admin, *, email: str | None = None, verified: bool = True) -> UUID:
    found = uuid7()
    admin.execute(
        "INSERT INTO core.app_user (id, issuer, idp_subject, email, email_verified, display_name) "
        "VALUES (%s, 'https://id.test', %s, %s, %s, %s)",
        (found, str(found), email or f"{found}@example.com", verified, f"Person {found}"),
    )
    return found


def member(admin: Admin, workspace_id: UUID, user_id: UUID, role: str = "engineer") -> None:
    admin.execute(
        "INSERT INTO core.membership (workspace_id, user_id, role) VALUES (%s, %s, %s)",
        (workspace_id, user_id, role),
    )


def org_admin(admin: Admin, organisation_id: UUID, user_id: UUID) -> None:
    admin.execute(
        "INSERT INTO core.org_admin (organisation_id, user_id) VALUES (%s, %s)", (organisation_id, user_id)
    )


def mark_support(admin: Admin, user_id: UUID) -> None:
    admin.execute("UPDATE core.app_user SET is_support = true WHERE id = %s", (user_id,))


def invitation(
    admin: Admin, workspace_id: UUID, email: str, inviter: UUID | None = None, expires: str = "7 days"
) -> tuple[UUID, str]:
    found, token = uuid7(), secrets.token_hex(32)
    admin.execute(
        "INSERT INTO core.invitation (id, organisation_id, workspace_id, role, email, invited_by, "
        "token_hash, expires_at) SELECT %s, organisation_id, id, 'reviewer', %s, %s, %s, "
        "now() + %s::interval FROM core.workspace WHERE id = %s",
        (found, email, inviter, hashlib.sha256(token.encode()).digest(), expires, workspace_id),
    )
    return found, token


# Test data written as the superuser: organisations, workspaces, users, memberships, admins, invitations.
