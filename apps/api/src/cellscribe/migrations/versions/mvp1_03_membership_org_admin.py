from alembic import op

from cellscribe.core.db.rls import force_row_security

revision = "mvp1_03"
down_revision = "mvp1_02"
branch_labels = None
depends_on = None

ROLES = "'workspace_admin', 'manager', 'reviewer', 'engineer', 'field_engineer', 'care_agent', 'viewer'"

MEMBERSHIP = f"""
CREATE TABLE core.membership (
  workspace_id uuid NOT NULL REFERENCES core.workspace (id),
  user_id      uuid NOT NULL REFERENCES core.app_user (id),
  role         text NOT NULL CONSTRAINT membership_role CHECK (role IN ({ROLES})),
  created_at   timestamptz NOT NULL DEFAULT now(),
  ended_at     timestamptz,
  version      integer NOT NULL DEFAULT 1,
  PRIMARY KEY (workspace_id, user_id)
)
"""
ORG_ADMIN = """
CREATE TABLE core.org_admin (
  organisation_id uuid NOT NULL REFERENCES core.organisation (id),
  user_id         uuid NOT NULL REFERENCES core.app_user (id),
  created_at      timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (organisation_id, user_id)
)
"""
MEMBERSHIP_READ = """
CREATE POLICY membership_read ON core.membership FOR SELECT TO cs_app
  USING (workspace_id = core.current_workspace() OR user_id = core.current_user_id())
"""

UPGRADE = [
    MEMBERSHIP,
    ORG_ADMIN,
    "CREATE INDEX membership_user ON core.membership (user_id)",
    "CREATE INDEX org_admin_user ON core.org_admin (user_id)",
    *force_row_security("core.membership"),
    *force_row_security("core.org_admin"),
    MEMBERSHIP_READ,
    "GRANT SELECT ON core.membership TO cs_app",
    "GRANT SELECT, INSERT, UPDATE ON core.membership, core.org_admin TO cs_definer",
]
DOWNGRADE = ["DROP TABLE core.org_admin", "DROP TABLE core.membership"]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# MVP-1: memberships, ended and never deleted, readable by cs_app only; organisation admins.
