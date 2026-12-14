from alembic import op

from cellscribe.core.db.rls import secure_tenant_table

revision = "p53_01"
down_revision = "p52_09"
branch_labels = None
depends_on = None

STEP_KEYS = (
    "'read_files', 'check_data_health', 'compare_baselines', 'match_signatures', "
    "'rank_impact', 'find_causes', 'write_notes', 'check_numbers'"
)
STEP_STATES = "'waiting', 'running', 'done', 'failed', 'not_run'"

RUN_COLUMNS = """
ALTER TABLE analysis.run
  ADD COLUMN version    bigint  NOT NULL DEFAULT 1 CONSTRAINT run_version CHECK (version > 0),
  ADD COLUMN cell_count integer NOT NULL DEFAULT 0 CONSTRAINT run_cell_count CHECK (cell_count >= 0),
  ADD COLUMN job_id     bigint
"""
RUN_LOAD = """
CREATE TABLE analysis.run_load (
  workspace_id uuid NOT NULL,
  run_id       uuid NOT NULL,
  load_id      uuid NOT NULL,
  PRIMARY KEY (workspace_id, run_id, load_id),
  CONSTRAINT run_load_run FOREIGN KEY (workspace_id, run_id) REFERENCES analysis.run (workspace_id, id),
  CONSTRAINT run_load_load FOREIGN KEY (workspace_id, load_id) REFERENCES intake.load (workspace_id, id)
)
"""
RUN_STEP = f"""
CREATE TABLE analysis.run_step (
  workspace_id  uuid    NOT NULL,
  run_id        uuid    NOT NULL,
  key           text    NOT NULL CONSTRAINT run_step_key CHECK (key IN ({STEP_KEYS})),
  state         text    NOT NULL DEFAULT 'waiting' CONSTRAINT run_step_state CHECK (state IN ({STEP_STATES})),
  started_at    timestamptz,
  finished_at   timestamptz,
  figure        jsonb,
  warnings      jsonb   NOT NULL DEFAULT '[]' CONSTRAINT run_step_warnings
                CHECK (jsonb_typeof(warnings) = 'array'),
  failure       jsonb,
  done_by_load  boolean NOT NULL DEFAULT false,
  CONSTRAINT run_step_once PRIMARY KEY (run_id, key),
  CONSTRAINT run_step_run FOREIGN KEY (workspace_id, run_id) REFERENCES analysis.run (workspace_id, id),
  CONSTRAINT run_step_times CHECK (finished_at IS NULL OR started_at IS NULL OR finished_at >= started_at)
)
"""

UPGRADE = [
    RUN_COLUMNS,
    RUN_LOAD,
    "CREATE INDEX run_load_by_load ON analysis.run_load (workspace_id, load_id)",
    *secure_tenant_table("analysis.run_load"),
    RUN_STEP,
    "CREATE INDEX run_step_by_run ON analysis.run_step (workspace_id, run_id)",
    *secure_tenant_table("analysis.run_step"),
]
DOWNGRADE = [
    "DROP TABLE analysis.run_step",
    "DROP TABLE analysis.run_load",
    "ALTER TABLE analysis.run DROP COLUMN job_id, DROP COLUMN cell_count, DROP COLUMN version",
]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# Batch 5.3: the run's version, cell count and job, the loads it read and its steps kept beyond the job.
