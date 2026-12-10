from alembic import op

from cellscribe.core.db.rls import secure_tenant_table
from cellscribe.core.db.values import FAULT_FAMILIES, SEVERITIES, sql_list

revision = "mvp6_02"
down_revision = "mvp6_01"
branch_labels = None
depends_on = None

FAMILIES = sql_list(FAULT_FAMILIES)
SEVERITY = sql_list(SEVERITIES)

FAULT_SIGNATURE = f"""
CREATE TABLE analysis.fault_signature (
  id           uuid PRIMARY KEY,
  workspace_id uuid NOT NULL REFERENCES core.workspace (id),
  family       text NOT NULL CONSTRAINT fault_signature_family CHECK (family IN ({FAMILIES})),
  code         text NOT NULL CONSTRAINT fault_signature_code CHECK (length(code) > 0),
  name         text NOT NULL,
  rule         jsonb NOT NULL,
  retired_at   timestamptz,
  version      integer NOT NULL DEFAULT 1,
  CONSTRAINT fault_signature_code_unique UNIQUE (workspace_id, code),
  CONSTRAINT fault_signature_in_workspace UNIQUE (workspace_id, id)
)
"""
EPISODE_GROUP = f"""
CREATE TABLE analysis.episode_group (
  id           uuid PRIMARY KEY,
  workspace_id uuid NOT NULL,
  run_id       uuid NOT NULL,
  name         text NOT NULL,
  severity     text NOT NULL
               CONSTRAINT episode_group_severity CHECK (severity IN ({SEVERITY})),
  started_on   date NOT NULL,
  ended_on     date,
  cell_count   integer NOT NULL CONSTRAINT episode_group_cell_count CHECK (cell_count > 0),
  impact       real NOT NULL,
  cause_code   text,
  CONSTRAINT episode_group_in_workspace UNIQUE (workspace_id, id),
  CONSTRAINT episode_group_run FOREIGN KEY (workspace_id, run_id) REFERENCES analysis.run (workspace_id, id),
  CONSTRAINT episode_group_days CHECK (ended_on IS NULL OR ended_on >= started_on)
)
"""

UPGRADE = [
    FAULT_SIGNATURE,
    *secure_tenant_table("analysis.fault_signature"),
    EPISODE_GROUP,
    "CREATE INDEX episode_group_run ON analysis.episode_group (workspace_id, run_id)",
    *secure_tenant_table("analysis.episode_group"),
]
DOWNGRADE = ["DROP TABLE analysis.episode_group", "DROP TABLE analysis.fault_signature"]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# MVP-6: the multi-KPI fault signatures and the network-wide episodes that fold cell episodes into one.
