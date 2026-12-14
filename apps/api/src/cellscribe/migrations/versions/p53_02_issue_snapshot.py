from alembic import op

revision = "p53_02"
down_revision = "p53_01"
branch_labels = None
depends_on = None

ISSUE_COLUMNS = """
ALTER TABLE analysis.issue
  ADD COLUMN band_low         real,
  ADD COLUMN band_high        real,
  ADD COLUMN baseline_days    smallint CONSTRAINT issue_baseline_days CHECK (baseline_days >= 0),
  ADD COLUMN gap              real,
  ADD COLUMN lowest_in_days   smallint
                              CONSTRAINT issue_lowest_in_days CHECK (lowest_in_days BETWEEN 0 AND 90),
  ADD COLUMN failed           bigint CONSTRAINT issue_failed CHECK (failed >= 0),
  ADD COLUMN failed_missing   text CONSTRAINT issue_failed_missing CHECK (length(failed_missing) > 0),
  ADD COLUMN attempts         bigint CONSTRAINT issue_attempts CHECK (attempts >= 0),
  ADD COLUMN attempts_missing text CONSTRAINT issue_attempts_missing CHECK (length(attempts_missing) > 0),
  ADD COLUMN users            bigint CONSTRAINT issue_users CHECK (users >= 0),
  ADD COLUMN users_missing    text CONSTRAINT issue_users_missing CHECK (length(users_missing) > 0),
  ADD COLUMN severity_reason  text CONSTRAINT issue_severity_reason CHECK (length(severity_reason) > 0),
  ADD COLUMN not_enough_data  boolean NOT NULL DEFAULT false,
  ADD COLUMN group_id         uuid,
  ADD CONSTRAINT issue_group FOREIGN KEY (workspace_id, group_id)
    REFERENCES analysis.episode_group (workspace_id, id)
"""
UPGRADE = [
    ISSUE_COLUMNS,
    "CREATE INDEX issue_by_run_rank ON analysis.issue (workspace_id, run_id, rank)",
    "CREATE INDEX issue_by_run_severity ON analysis.issue (workspace_id, run_id, severity, rank)",
]
COLUMNS = [
    "band_low",
    "band_high",
    "baseline_days",
    "gap",
    "lowest_in_days",
    "failed",
    "failed_missing",
    "attempts",
    "attempts_missing",
    "users",
    "users_missing",
    "severity_reason",
    "not_enough_data",
    "group_id",
]
DOWNGRADE = [
    "DROP INDEX analysis.issue_by_run_severity",
    "DROP INDEX analysis.issue_by_run_rank",
    "ALTER TABLE analysis.issue " + ", ".join(f"DROP COLUMN {name}" for name in COLUMNS),
]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# Batch 5.3: what an issue stored when its run ran, the band, the gap, the impact counts and its group.
