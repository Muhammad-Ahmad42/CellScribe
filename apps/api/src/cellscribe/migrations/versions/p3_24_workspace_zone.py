from alembic import op

from cellscribe.core.db.audit import drop_row_audit, row_audit
from cellscribe.core.db.rls import secure_tenant_table

revision = "p3_24"
down_revision = "p3_23"
branch_labels = None
depends_on = None

TABLE = "core.workspace_zone"
WORKSPACE_ZONE = """
CREATE TABLE core.workspace_zone (
  workspace_id uuid NOT NULL REFERENCES core.workspace (id),
  time_zone    text NOT NULL CONSTRAINT workspace_zone_name CHECK (length(time_zone) BETWEEN 1 AND 64),
  effective_on date NOT NULL,
  set_by       uuid REFERENCES core.app_user (id),
  set_at       timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (workspace_id, effective_on)
)
"""

UPGRADE = [
    WORKSPACE_ZONE,
    "CREATE INDEX workspace_zone_set_by ON core.workspace_zone (set_by)",
    *secure_tenant_table(TABLE, privileges=("SELECT", "INSERT", "UPDATE")),
    *row_audit(TABLE, ("effective_on",)),
]
DOWNGRADE = [drop_row_audit(TABLE), "DROP TABLE core.workspace_zone"]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# MVP-1 (P287): the workspace's time zone history, one row per zone and the local day it takes effect.
