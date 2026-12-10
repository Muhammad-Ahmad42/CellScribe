from alembic import op

from cellscribe.core.db.definer import hand_to_definer
from cellscribe.core.db.rls import secure_tenant_table

revision = "mvp1_06"
down_revision = "mvp1_05"
branch_labels = None
depends_on = None

SUPPORT_GRANT = """
CREATE TABLE core.support_grant (
  id           uuid PRIMARY KEY,
  workspace_id uuid NOT NULL REFERENCES core.workspace (id),
  grantee_id   uuid NOT NULL REFERENCES core.app_user (id),
  granted_by   uuid NOT NULL REFERENCES core.app_user (id),
  reason       text NOT NULL,
  starts_at    timestamptz NOT NULL DEFAULT now(),
  ends_at      timestamptz NOT NULL,
  revoked_at   timestamptz,
  revoked_by   uuid REFERENCES core.app_user (id),
  last_used_at timestamptz,
  created_at   timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT support_grant_window CHECK (ends_at > starts_at)
)
"""
SUPPORT_ACTIVE = """
CREATE FUNCTION core.support_active(p_workspace uuid) RETURNS boolean
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$ SELECT EXISTS (
       SELECT 1 FROM core.support_grant g JOIN core.app_user u ON u.id = g.grantee_id
        WHERE g.workspace_id = p_workspace AND g.grantee_id = core.current_user_id()
          AND u.is_support AND g.revoked_at IS NULL
          AND g.starts_at <= now() AND now() < g.ends_at) $$
"""
MEMBERSHIP_SUPPORT_READ = """
CREATE POLICY support_read ON core.membership FOR SELECT TO cs_support
  USING (workspace_id = core.current_workspace() AND core.support_active(workspace_id))
"""

UPGRADE = [
    SUPPORT_GRANT,
    "CREATE INDEX support_grant_lookup ON core.support_grant (workspace_id, grantee_id, ends_at)",
    SUPPORT_ACTIVE,
    *hand_to_definer("core.support_active(uuid)", ["cs_support"]),
    *secure_tenant_table("core.support_grant", privileges=("SELECT",), support_read=False),
    "GRANT SELECT, INSERT, UPDATE ON core.support_grant TO cs_definer",
    MEMBERSHIP_SUPPORT_READ,
    "GRANT SELECT ON core.membership TO cs_support",
]
DOWNGRADE = [
    "REVOKE SELECT ON core.membership FROM cs_support",
    "DROP POLICY support_read ON core.membership",
    "DROP TABLE core.support_grant",
    "DROP FUNCTION core.support_active(uuid)",
]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# MVP-1: time-limited support grants, the support_active helper and the support read policy on members.
