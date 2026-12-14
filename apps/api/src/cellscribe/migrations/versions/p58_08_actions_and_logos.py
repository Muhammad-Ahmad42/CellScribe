from alembic import op

from cellscribe.core.db.rls import secure_tenant_table

revision = "p58_08"
down_revision = "p58_07"
branch_labels = None
depends_on = None

LOGO = """
CREATE TABLE delivery.branding_logo (
  id            uuid PRIMARY KEY,
  workspace_id  uuid NOT NULL REFERENCES core.workspace (id),
  logo_key      text NOT NULL CONSTRAINT branding_logo_key CHECK (length(logo_key) > 0),
  logo_mail_key text NOT NULL CONSTRAINT branding_logo_mail_key CHECK (length(logo_mail_key) > 0),
  details       jsonb NOT NULL,
  first_version integer NOT NULL CONSTRAINT branding_logo_first CHECK (first_version > 0),
  last_version  integer,
  created_by    uuid REFERENCES core.app_user (id),
  created_at    timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT branding_logo_span CHECK (last_version IS NULL OR last_version >= first_version),
  CONSTRAINT branding_logo_keys UNIQUE (workspace_id, logo_key)
)
"""
ACTION_CHECKS = (
    "ADD CONSTRAINT action_title_size CHECK (length(title) BETWEEN 3 AND 120), "
    "ADD CONSTRAINT action_owner_size CHECK (length(owner) BETWEEN 2 AND 80), "
    "ADD CONSTRAINT action_reference_size CHECK (length(reference) BETWEEN 1 AND 80), "
    "ADD CONSTRAINT action_hints CHECK (jsonb_typeof(hints) = 'array' AND jsonb_array_length(hints) <= 5)"
)
UPGRADE = [
    "ALTER TABLE ai.action ADD COLUMN superseded_at timestamptz",
    "GRANT UPDATE (superseded_at) ON ai.action TO cs_app",
    "CREATE UNIQUE INDEX action_title_once ON ai.action (workspace_id, cause_code, lower(title)) "
    "WHERE superseded_at IS NULL AND retired_at IS NULL",
    f"ALTER TABLE ai.action {ACTION_CHECKS}",
    LOGO,
    "CREATE INDEX branding_logo_by_version ON delivery.branding_logo (workspace_id, first_version)",
    *secure_tenant_table("delivery.branding_logo", privileges=("SELECT", "INSERT")),
    "GRANT UPDATE (last_version) ON delivery.branding_logo TO cs_app",
]
DOWNGRADE = [
    "DROP TABLE delivery.branding_logo",
    "ALTER TABLE ai.action DROP CONSTRAINT action_hints, DROP CONSTRAINT action_reference_size, "
    "DROP CONSTRAINT action_owner_size, DROP CONSTRAINT action_title_size",
    "DROP INDEX ai.action_title_once",
    "REVOKE UPDATE (superseded_at) ON ai.action FROM cs_app",
    "ALTER TABLE ai.action DROP COLUMN superseded_at",
]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# Batch 5.8: action library supersede mark, uniqueness and size checks; each logo upload and its versions.
