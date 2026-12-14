from alembic import op

from cellscribe.core.db.audit import drop_row_audit, row_audit
from cellscribe.core.db.rls import secure_tenant_table

revision = "p55_02"
down_revision = "p55_01"
branch_labels = None
depends_on = None

SETTING = """
CREATE TABLE workflow.approver_setting (
  workspace_id uuid PRIMARY KEY REFERENCES core.workspace (id),
  version      integer NOT NULL DEFAULT 1 CONSTRAINT approver_setting_version CHECK (version > 0),
  updated_by   uuid REFERENCES core.app_user (id),
  updated_at   timestamptz NOT NULL DEFAULT now()
)
"""
UPGRADE = [
    SETTING,
    *secure_tenant_table("workflow.approver_setting", privileges=("SELECT", "INSERT", "UPDATE")),
    *row_audit("workflow.approver_setting", ["workspace_id"]),
]
DOWNGRADE = [drop_row_audit("workflow.approver_setting"), "DROP TABLE workflow.approver_setting"]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# Batch 5.5: one version for the whole approvers form, as the contract's ETag needs; a missing row reads as 0.
