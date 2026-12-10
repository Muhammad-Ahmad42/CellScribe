from alembic import op

from cellscribe.core.db.rls import force_row_security

revision = "mvp2_01"
down_revision = "mvp1_11"
branch_labels = None
depends_on = None

JOB = """
CREATE TABLE core.job (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  workspace_id uuid,
  kind         text NOT NULL CONSTRAINT job_kind CHECK (length(kind) > 0),
  payload      jsonb NOT NULL,
  dedupe_key   text CONSTRAINT job_dedupe UNIQUE,
  run_after    timestamptz NOT NULL DEFAULT now(),
  attempts     smallint NOT NULL DEFAULT 0,
  max_attempts smallint NOT NULL DEFAULT 5 CONSTRAINT job_max_attempts CHECK (max_attempts > 0),
  locked_by    text,
  locked_at    timestamptz,
  lock_token   uuid,
  step         text,
  created_at   timestamptz NOT NULL DEFAULT now(),
  done_at      timestamptz,
  failed_at    timestamptz,
  last_error   text
)
"""

UPGRADE = [
    JOB,
    "CREATE INDEX job_ready ON core.job (kind, run_after) WHERE done_at IS NULL AND failed_at IS NULL",
    "CREATE INDEX job_workspace ON core.job (workspace_id, id)",
    "CREATE INDEX job_created ON core.job (created_at)",
    *force_row_security("core.job"),
    "GRANT SELECT, INSERT, UPDATE ON core.job TO cs_definer",
]
DOWNGRADE = ["DROP TABLE core.job"]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# MVP-2: the job queue with its lock token and step; forced row-level security, no policy, no cs_app grant.
