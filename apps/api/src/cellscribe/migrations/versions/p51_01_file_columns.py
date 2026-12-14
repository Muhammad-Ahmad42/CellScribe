from alembic import op

revision = "p51_01"
down_revision = "p44_13"
branch_labels = None
depends_on = None

UPGRADE = [
    "ALTER TABLE intake.file ADD COLUMN replaces_load_id uuid",
    "ALTER TABLE intake.file ADD CONSTRAINT file_replaces_load FOREIGN KEY (workspace_id, replaces_load_id) "
    "REFERENCES intake.load (workspace_id, id)",
    "ALTER TABLE intake.file ADD COLUMN job_id bigint CONSTRAINT file_job CHECK (job_id > 0)",
    "ALTER TABLE intake.file ADD COLUMN failure_trace text "
    "CONSTRAINT file_failure_trace CHECK (failure_trace ~ '^[0-9a-f]{32}$')",
    "CREATE INDEX file_by_job ON intake.file (workspace_id, job_id) WHERE job_id IS NOT NULL",
]
DOWNGRADE = [
    "DROP INDEX intake.file_by_job",
    "ALTER TABLE intake.file DROP COLUMN failure_trace",
    "ALTER TABLE intake.file DROP COLUMN job_id",
    "ALTER TABLE intake.file DROP CONSTRAINT file_replaces_load",
    "ALTER TABLE intake.file DROP COLUMN replaces_load_id",
]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# Batch 5.1: a file names the load it replaces, its current job and the trace of its failure.
