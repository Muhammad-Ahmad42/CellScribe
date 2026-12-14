from alembic import op

from cellscribe.core.db.rls import secure_tenant_table

revision = "p59_03"
down_revision = "p59_02"
branch_labels = None
depends_on = None

NEIGHBOUR = """
CREATE TABLE net.neighbour (
  id                uuid PRIMARY KEY,
  workspace_id      uuid NOT NULL REFERENCES core.workspace (id),
  cell_id           integer NOT NULL,
  neighbour_cell_id integer NOT NULL,
  source            text NOT NULL CONSTRAINT neighbour_source CHECK (source IN ('config', 'measured')),
  handover_attempts integer NOT NULL DEFAULT 0 CONSTRAINT neighbour_attempts CHECK (handover_attempts >= 0),
  handover_success  real CONSTRAINT neighbour_success CHECK (handover_success BETWEEN 0 AND 100),
  updated_on        date NOT NULL DEFAULT current_date,
  CONSTRAINT neighbour_once UNIQUE (workspace_id, cell_id, neighbour_cell_id),
  CONSTRAINT neighbour_cell FOREIGN KEY (workspace_id, cell_id) REFERENCES net.cell (workspace_id, id),
  CONSTRAINT neighbour_other FOREIGN KEY (workspace_id, neighbour_cell_id)
    REFERENCES net.cell (workspace_id, id)
)
"""
CONFIG_CHANGE = """
CREATE TABLE net.config_change (
  id           uuid PRIMARY KEY,
  workspace_id uuid NOT NULL REFERENCES core.workspace (id),
  cell_id      integer NOT NULL,
  changed_at   timestamptz NOT NULL,
  kind         text NOT NULL CONSTRAINT config_change_kind
                    CHECK (kind IN ('parameter', 'hardware', 'software')),
  parameter    text,
  old_value    text,
  new_value    text,
  source       text NOT NULL DEFAULT 'oss' CONSTRAINT config_change_source
                    CHECK (source IN ('oss', 'manual')),
  load_id      uuid,
  CONSTRAINT config_change_cell FOREIGN KEY (workspace_id, cell_id) REFERENCES net.cell (workspace_id, id)
)
"""
ALARM = """
CREATE TABLE net.alarm (
  id           uuid PRIMARY KEY,
  workspace_id uuid NOT NULL REFERENCES core.workspace (id),
  cell_id      integer NOT NULL,
  code         text NOT NULL,
  severity     text NOT NULL CONSTRAINT alarm_severity
                    CHECK (severity IN ('critical', 'major', 'minor', 'warning')),
  raised_at    timestamptz NOT NULL,
  cleared_at   timestamptz,
  description  text,
  CONSTRAINT alarm_cell FOREIGN KEY (workspace_id, cell_id) REFERENCES net.cell (workspace_id, id)
)
"""
UPGRADE = [
    NEIGHBOUR,
    "CREATE INDEX neighbour_other ON net.neighbour (workspace_id, neighbour_cell_id)",
    *secure_tenant_table("net.neighbour"),
    CONFIG_CHANGE,
    "CREATE INDEX config_change_cell ON net.config_change (workspace_id, cell_id, changed_at DESC)",
    *secure_tenant_table("net.config_change"),
    ALARM,
    "CREATE INDEX alarm_cell ON net.alarm (workspace_id, cell_id, raised_at DESC)",
    "CREATE INDEX alarm_open ON net.alarm (workspace_id, raised_at) WHERE cleared_at IS NULL",
    *secure_tenant_table("net.alarm"),
]
DOWNGRADE = ["DROP TABLE net.alarm", "DROP TABLE net.config_change", "DROP TABLE net.neighbour"]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# Batch 5.9 network: neighbour relations, configuration changes and alarms per cell.
