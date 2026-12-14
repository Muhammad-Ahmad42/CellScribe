from alembic import op

from cellscribe.core.db.rls import secure_tenant_table

revision = "p52_04"
down_revision = "p52_03"
branch_labels = None
depends_on = None

STATES = "'running', 'passed', 'problems', 'failed'"
STEPS = "'checking_file', 'checking_columns', 'reading_rows'"
REASONS = "'no_cell_column', 'no_date_column', 'no_kpi_column', 'file_unreadable'"
REJECT_COLUMNS = "workspace_id, test_id, row_number, column_name, reason_code, detail, created_at"
CODES = "'unknown_cell', 'bad_date', 'outside_period', 'repeated_row'"

SOURCE_TEST = f"""
CREATE TABLE intake.source_test (
  id              uuid PRIMARY KEY,
  workspace_id    uuid NOT NULL,
  source_id       uuid NOT NULL,
  job_id          bigint CONSTRAINT source_test_job CHECK (job_id > 0),
  draft           boolean NOT NULL DEFAULT false,
  draft_columns   jsonb,
  state           text NOT NULL DEFAULT 'running' CONSTRAINT source_test_state CHECK (state IN ({STATES})),
  step            text CONSTRAINT source_test_step CHECK (step IN ({STEPS})),
  file_id         uuid,
  file_name       text CONSTRAINT source_test_file_name CHECK (length(file_name) > 0),
  columns_found   integer CONSTRAINT source_test_columns_found CHECK (columns_found >= 0),
  columns_mapped  integer CONSTRAINT source_test_columns_mapped CHECK (columns_mapped >= 0),
  rows_read       integer CONSTRAINT source_test_rows_read CHECK (rows_read >= 0),
  rows_rejected   integer CONSTRAINT source_test_rows_rejected CHECK (rows_rejected >= 0),
  cells           integer CONSTRAINT source_test_cells CHECK (cells >= 0),
  first_day       date,
  last_day        date,
  reason          text CONSTRAINT source_test_reason CHECK (reason IN ({REASONS})),
  result          jsonb NOT NULL DEFAULT '{{}}',
  created_by      uuid REFERENCES core.app_user (id),
  started_at      timestamptz NOT NULL DEFAULT now(),
  finished_at     timestamptz,
  CONSTRAINT source_test_draft CHECK (draft OR draft_columns IS NULL),
  CONSTRAINT source_test_step_running CHECK (state = 'running' OR step IS NULL),
  CONSTRAINT source_test_finished CHECK ((state = 'running') = (finished_at IS NULL)),
  CONSTRAINT source_test_period CHECK (last_day >= first_day),
  CONSTRAINT source_test_in_workspace UNIQUE (workspace_id, id),
  CONSTRAINT source_test_source FOREIGN KEY (workspace_id, source_id)
    REFERENCES intake.source (workspace_id, id),
  CONSTRAINT source_test_file FOREIGN KEY (workspace_id, file_id) REFERENCES intake.file (workspace_id, id)
)
"""
SOURCE_TEST_REJECT = f"""
CREATE TABLE intake.source_test_reject (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  workspace_id uuid NOT NULL,
  test_id      uuid NOT NULL,
  row_number   integer NOT NULL CONSTRAINT source_test_reject_row CHECK (row_number > 0),
  column_name  text,
  reason_code  text NOT NULL CONSTRAINT source_test_reject_reason CHECK (reason_code IN ({CODES})),
  detail       text,
  created_at   timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT source_test_reject_test FOREIGN KEY (workspace_id, test_id)
    REFERENCES intake.source_test (workspace_id, id) ON DELETE CASCADE
)
"""
UPGRADE = [
    SOURCE_TEST,
    "CREATE UNIQUE INDEX source_test_running ON intake.source_test (workspace_id, source_id) "
    "WHERE state = 'running'",
    "CREATE INDEX source_test_by_source ON intake.source_test (workspace_id, source_id, started_at DESC)",
    "CREATE INDEX source_test_by_age ON intake.source_test (started_at)",
    "CREATE INDEX source_test_by_file ON intake.source_test (workspace_id, file_id) "
    "WHERE file_id IS NOT NULL",
    *secure_tenant_table("intake.source_test", privileges=("SELECT", "INSERT", "UPDATE")),
    SOURCE_TEST_REJECT,
    "CREATE INDEX source_test_reject_by_test "
    "ON intake.source_test_reject (workspace_id, test_id, row_number)",
    *secure_tenant_table("intake.source_test_reject", privileges=("SELECT",)),
    f"GRANT INSERT ({REJECT_COLUMNS}) ON intake.source_test_reject TO cs_app",
]
DOWNGRADE = ["DROP TABLE intake.source_test_reject", "DROP TABLE intake.source_test"]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# Batch 5.2: a source test and its would-be rejects, kept 30 days, one running test per source.
