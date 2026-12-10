from alembic import op

from cellscribe.core.db.rls import secure_tenant_table

revision = "mvp4_02"
down_revision = "mvp4_01"
branch_labels = None
depends_on = None

FILE_STATES = "'received', 'checking', 'loading', 'loaded', 'failed', 'infected'"
FAILURES = "'format_not_recognised', 'rows_rejected', 'attempts_exhausted', 'malware_found'"

FILE = f"""
CREATE TABLE intake.file (
  id           uuid PRIMARY KEY,
  workspace_id uuid NOT NULL REFERENCES core.workspace (id),
  source_id    uuid NOT NULL,
  name         text NOT NULL CONSTRAINT file_name CHECK (length(name) > 0),
  media_type   text,
  size_bytes   bigint NOT NULL CONSTRAINT file_size CHECK (size_bytes > 0),
  sha256       bytea NOT NULL CONSTRAINT file_sha256 CHECK (octet_length(sha256) = 32),
  object_key   text,
  state        text NOT NULL DEFAULT 'received' CONSTRAINT file_state CHECK (state IN ({FILE_STATES})),
  failure_code text CONSTRAINT file_failure CHECK (failure_code IN ({FAILURES})),
  uploaded_by  uuid REFERENCES core.app_user (id),
  received_at  timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT file_once UNIQUE (workspace_id, sha256),
  CONSTRAINT file_in_workspace UNIQUE (workspace_id, id),
  CONSTRAINT file_source FOREIGN KEY (workspace_id, source_id) REFERENCES intake.source (workspace_id, id)
)
"""
LOAD = """
CREATE TABLE intake.load (
  id             uuid PRIMARY KEY,
  workspace_id   uuid NOT NULL,
  file_id        uuid NOT NULL,
  source_id      uuid NOT NULL,
  column_map_id  uuid,
  state          text NOT NULL DEFAULT 'checking'
                 CONSTRAINT load_state CHECK (state IN ('checking', 'loaded', 'failed', 'superseded')),
  first_day      date,
  last_day       date,
  rows_read      integer CONSTRAINT load_rows_read CHECK (rows_read >= 0),
  rows_loaded    integer CONSTRAINT load_rows_loaded CHECK (rows_loaded >= 0),
  rows_rejected  integer CONSTRAINT load_rows_rejected CHECK (rows_rejected >= 0),
  cells_expected integer CONSTRAINT load_cells_expected CHECK (cells_expected >= 0),
  cells_reported integer CONSTRAINT load_cells_reported CHECK (cells_reported >= 0),
  health_score   smallint CONSTRAINT load_health_score CHECK (health_score BETWEEN 0 AND 100),
  health_parts   jsonb NOT NULL DEFAULT '{}',
  superseded_by  uuid,
  started_at     timestamptz NOT NULL DEFAULT now(),
  finished_at    timestamptz,
  CONSTRAINT load_period CHECK (last_day >= first_day),
  CONSTRAINT load_in_workspace UNIQUE (workspace_id, id),
  CONSTRAINT load_file FOREIGN KEY (workspace_id, file_id) REFERENCES intake.file (workspace_id, id),
  CONSTRAINT load_source FOREIGN KEY (workspace_id, source_id) REFERENCES intake.source (workspace_id, id),
  CONSTRAINT load_column_map FOREIGN KEY (workspace_id, column_map_id)
    REFERENCES kpi.column_map (workspace_id, id),
  CONSTRAINT load_superseded_by FOREIGN KEY (workspace_id, superseded_by)
    REFERENCES intake.load (workspace_id, id)
)
"""
REJECT = """
CREATE TABLE intake.reject (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  workspace_id uuid NOT NULL,
  load_id      uuid NOT NULL,
  row_number   integer NOT NULL CONSTRAINT reject_row CHECK (row_number > 0),
  column_name  text,
  reason_code  text NOT NULL CONSTRAINT reject_reason
               CHECK (reason_code IN ('unknown_cell', 'bad_date', 'outside_period', 'repeated_row')),
  detail       text,
  created_at   timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT reject_load FOREIGN KEY (workspace_id, load_id) REFERENCES intake.load (workspace_id, id)
)
"""

UPGRADE = [
    FILE,
    *secure_tenant_table("intake.file", privileges=("SELECT", "INSERT", "UPDATE")),
    LOAD,
    "CREATE INDEX load_source_period ON intake.load (workspace_id, source_id, first_day)",
    *secure_tenant_table("intake.load", privileges=("SELECT", "INSERT", "UPDATE")),
    REJECT,
    "CREATE INDEX reject_by_load ON intake.reject (workspace_id, load_id, row_number)",
    *secure_tenant_table("intake.reject", privileges=("SELECT", "INSERT", "DELETE")),
]
DOWNGRADE = ["DROP TABLE intake.reject", "DROP TABLE intake.load", "DROP TABLE intake.file"]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# MVP-4: received files keyed by SHA-256, their loads with health and superseding load, and rejected rows.
