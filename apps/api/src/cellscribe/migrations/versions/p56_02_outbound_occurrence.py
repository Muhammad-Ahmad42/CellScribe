from alembic import op

from cellscribe.core.db.rls import secure_tenant_table

revision = "p56_02"
down_revision = "p56_01"
branch_labels = None
depends_on = None

ITEM = """
CREATE TABLE delivery.outbound_item (
  workspace_id uuid NOT NULL REFERENCES core.workspace (id),
  outbound_id  uuid NOT NULL,
  approval_id  uuid,
  hold_id      uuid REFERENCES intake.hold (id),
  created_at   timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT outbound_item_one CHECK (num_nonnulls(approval_id, hold_id) = 1),
  CONSTRAINT outbound_item_outbound FOREIGN KEY (workspace_id, outbound_id)
    REFERENCES delivery.outbound (workspace_id, id),
  CONSTRAINT outbound_item_approval FOREIGN KEY (workspace_id, approval_id)
    REFERENCES workflow.approval (workspace_id, id)
)
"""
UPGRADE = [
    "ALTER TABLE delivery.outbound ADD COLUMN occurrence text CONSTRAINT outbound_occurrence "
    "CHECK (length(occurrence) BETWEEN 1 AND 200)",
    "CREATE UNIQUE INDEX outbound_once ON delivery.outbound "
    "(organisation_id, workspace_id, template, address, occurrence) NULLS NOT DISTINCT "
    "WHERE occurrence IS NOT NULL",
    ITEM,
    "CREATE UNIQUE INDEX outbound_item_approval_once ON delivery.outbound_item (outbound_id, approval_id) "
    "WHERE approval_id IS NOT NULL",
    "CREATE UNIQUE INDEX outbound_item_hold_once ON delivery.outbound_item (outbound_id, hold_id) "
    "WHERE hold_id IS NOT NULL",
    "CREATE INDEX outbound_item_by_outbound ON delivery.outbound_item (workspace_id, outbound_id)",
    *secure_tenant_table("delivery.outbound_item", privileges=("SELECT", "INSERT"), support_read=False),
]
DOWNGRADE = [
    "DROP TABLE delivery.outbound_item",
    "DROP INDEX delivery.outbound_once",
    "ALTER TABLE delivery.outbound DROP COLUMN occurrence",
]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# Batch 5.6: one occurrence key per email send, and the approvals and holds each email covered.
