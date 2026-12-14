from alembic import op

from cellscribe.core.db.audit import drop_row_audit, row_audit
from cellscribe.core.db.rls import secure_tenant_table

revision = "p51_05"
down_revision = "p51_04"
branch_labels = None
depends_on = None

RULE_SET = """
CREATE TABLE intake.file_rule_set (
  workspace_id uuid PRIMARY KEY REFERENCES core.workspace (id),
  version      integer NOT NULL DEFAULT 1 CONSTRAINT file_rule_set_version CHECK (version > 0),
  updated_by   uuid REFERENCES core.app_user (id),
  updated_at   timestamptz NOT NULL DEFAULT now()
)
"""
UPGRADE = [
    RULE_SET,
    *secure_tenant_table("intake.file_rule_set", privileges=("SELECT", "INSERT", "UPDATE")),
    *row_audit("intake.file_rule_set", ["workspace_id"]),
    "ALTER TABLE intake.file_rule DROP COLUMN version",
]
DOWNGRADE = [
    "ALTER TABLE intake.file_rule ADD COLUMN version integer NOT NULL DEFAULT 1",
    drop_row_audit("intake.file_rule_set"),
    "DROP TABLE intake.file_rule_set",
]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# Batch 5.1: one version for a workspace's whole file-rule set, as the contract's ETag needs.
