from alembic import op

from cellscribe.core.db.rls import secure_tenant_table

revision = "p52_05"
down_revision = "p52_04"
branch_labels = None
depends_on = None

REJECT_COLUMNS = "workspace_id, import_id, row_number, column_name, reason_code, detail, created_at"
CODES = (
    "'missing_site', 'missing_coordinates', 'bad_coordinates', 'repeated_cell', 'bad_azimuth', "
    "'missing_cell_name', 'unknown_band'"
)

TOPOLOGY_IMPORT = """
CREATE TABLE net.topology_import (
  id            uuid PRIMARY KEY,
  workspace_id  uuid NOT NULL REFERENCES core.workspace (id),
  file_name     text NOT NULL CONSTRAINT topology_import_name CHECK (length(file_name) > 0),
  sha256        bytea NOT NULL CONSTRAINT topology_import_sha256 CHECK (octet_length(sha256) = 32),
  size_bytes    bigint NOT NULL CONSTRAINT topology_import_size CHECK (size_bytes > 0),
  object_key    text,
  state         text NOT NULL DEFAULT 'checking'
                CONSTRAINT topology_import_state CHECK (state IN ('checking', 'imported', 'failed')),
  failure_code  text CONSTRAINT topology_import_failure CHECK (failure_code ~ '^[a-z][a-z_]{0,62}$'),
  job_id        bigint CONSTRAINT topology_import_job CHECK (job_id > 0),
  rows_read     integer CONSTRAINT topology_import_rows_read CHECK (rows_read >= 0),
  sites         integer CONSTRAINT topology_import_sites CHECK (sites >= 0),
  sites_added   integer CONSTRAINT topology_import_sites_added CHECK (sites_added >= 0),
  cells         integer CONSTRAINT topology_import_cells CHECK (cells >= 0),
  cells_updated integer CONSTRAINT topology_import_cells_updated CHECK (cells_updated >= 0),
  groups        integer CONSTRAINT topology_import_groups CHECK (groups >= 0),
  rows_rejected integer CONSTRAINT topology_import_rows_rejected CHECK (rows_rejected >= 0),
  imported_by   uuid REFERENCES core.app_user (id),
  started_at    timestamptz NOT NULL DEFAULT now(),
  finished_at   timestamptz,
  CONSTRAINT topology_import_failed CHECK (state = 'failed' OR failure_code IS NULL),
  CONSTRAINT topology_import_finished CHECK ((state = 'checking') = (finished_at IS NULL)),
  CONSTRAINT topology_import_in_workspace UNIQUE (workspace_id, id)
)
"""
TOPOLOGY_REJECT = f"""
CREATE TABLE net.topology_reject (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  workspace_id uuid NOT NULL,
  import_id    uuid NOT NULL,
  row_number   integer NOT NULL CONSTRAINT topology_reject_row CHECK (row_number > 0),
  column_name  text NOT NULL CONSTRAINT topology_reject_column CHECK (length(column_name) > 0),
  reason_code  text NOT NULL CONSTRAINT topology_reject_reason CHECK (reason_code IN ({CODES})),
  detail       text,
  created_at   timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT topology_reject_import FOREIGN KEY (workspace_id, import_id)
    REFERENCES net.topology_import (workspace_id, id)
)
"""
UPGRADE = [
    TOPOLOGY_IMPORT,
    "CREATE INDEX topology_import_recent ON net.topology_import (workspace_id, started_at DESC)",
    "CREATE INDEX topology_import_by_user ON net.topology_import (imported_by) WHERE imported_by IS NOT NULL",
    *secure_tenant_table("net.topology_import", privileges=("SELECT", "INSERT", "UPDATE")),
    TOPOLOGY_REJECT,
    "CREATE INDEX topology_reject_by_import ON net.topology_reject (workspace_id, import_id, row_number)",
    "CREATE INDEX topology_reject_by_age ON net.topology_reject (created_at)",
    *secure_tenant_table("net.topology_reject", privileges=("SELECT",)),
    f"GRANT INSERT ({REJECT_COLUMNS}) ON net.topology_reject TO cs_app",
]
DOWNGRADE = ["DROP TABLE net.topology_reject", "DROP TABLE net.topology_import"]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# Batch 5.2: one site-list upload with its counts, and its rejected rows (J7).
