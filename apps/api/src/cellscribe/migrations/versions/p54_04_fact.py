from alembic import op

from cellscribe.core.db.rls import secure_tenant_table

revision = "p54_04"
down_revision = "p54_03"
branch_labels = None
depends_on = None

FACT = """
CREATE TABLE ai.fact (
  id           text PRIMARY KEY
               CONSTRAINT fact_id CHECK (id ~ '^[a-z_]+\\.[A-Za-z0-9_-]+$' AND length(id) <= 64),
  workspace_id uuid NOT NULL REFERENCES core.workspace (id),
  packet_id    uuid NOT NULL,
  key          text NOT NULL CONSTRAINT fact_key CHECK (length(key) > 0),
  kind         text NOT NULL
               CONSTRAINT fact_kind CHECK (kind IN ('kpi_value', 'baseline', 'aggregate', 'count')),
  CONSTRAINT fact_once UNIQUE (packet_id, key),
  CONSTRAINT fact_packet FOREIGN KEY (workspace_id, packet_id) REFERENCES ai.facts_packet (workspace_id, id)
)
"""
UPGRADE = [FACT, *secure_tenant_table("ai.fact", privileges=("SELECT", "INSERT"), support_read=True)]
DOWNGRADE = ["DROP TABLE ai.fact"]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# Batch 5.4: the opaque fact IDs of a packet, one row per fact key.
