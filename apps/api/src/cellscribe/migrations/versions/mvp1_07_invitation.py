from alembic import op

from cellscribe.core.db.rls import secure_tenant_table

revision = "mvp1_07"
down_revision = "mvp1_06"
branch_labels = None
depends_on = None

ROLES = "'workspace_admin', 'manager', 'reviewer', 'engineer', 'field_engineer', 'care_agent', 'viewer'"

INVITATION = f"""
CREATE TABLE core.invitation (
  id               uuid PRIMARY KEY,
  kind             text NOT NULL DEFAULT 'member'
                   CONSTRAINT invitation_kind CHECK (kind IN ('member', 'organisation_admin')),
  organisation_id  uuid NOT NULL REFERENCES core.organisation (id),
  workspace_id     uuid,
  role             text CONSTRAINT invitation_role CHECK (role IN ({ROLES})),
  email            text NOT NULL,
  invited_by       uuid REFERENCES core.app_user (id),
  token_hash       bytea,
  created_at       timestamptz NOT NULL DEFAULT now(),
  expires_at       timestamptz NOT NULL,
  accepted_at      timestamptz,
  accepted_user_id uuid REFERENCES core.app_user (id),
  revoked_at       timestamptz,
  CONSTRAINT invitation_workspace FOREIGN KEY (workspace_id, organisation_id)
    REFERENCES core.workspace (id, organisation_id),
  CONSTRAINT invitation_scope CHECK (
    (kind = 'member' AND workspace_id IS NOT NULL AND role IS NOT NULL)
    OR (kind = 'organisation_admin' AND workspace_id IS NULL AND role IS NULL))
)
"""
ORGANISATION_POLICY = """
CREATE POLICY invitation_organisation ON core.invitation TO cs_app
  USING (workspace_id IS NULL AND core.is_org_admin(organisation_id))
  WITH CHECK (workspace_id IS NULL AND core.is_org_admin(organisation_id))
"""

UPGRADE = [
    INVITATION,
    "CREATE UNIQUE INDEX invitation_token ON core.invitation (token_hash) WHERE token_hash IS NOT NULL",
    "CREATE INDEX invitation_workspace_email ON core.invitation (workspace_id, lower(email))",
    *secure_tenant_table("core.invitation", privileges=("SELECT", "INSERT", "UPDATE"), support_read=False),
    ORGANISATION_POLICY,
    "GRANT SELECT, INSERT, UPDATE ON core.invitation TO cs_definer",
]
DOWNGRADE = ["DROP TABLE core.invitation"]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# MVP-1: invitations to a workspace or to administer an organisation, holding only the token's hash.
