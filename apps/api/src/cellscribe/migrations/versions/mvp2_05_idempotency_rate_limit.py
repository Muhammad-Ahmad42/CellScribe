from alembic import op

from cellscribe.core.db.rls import secure_tenant_table

revision = "mvp2_05"
down_revision = "mvp2_04"
branch_labels = None
depends_on = None

IDEMPOTENCY = """
CREATE TABLE core.idempotency (
  workspace_id uuid NOT NULL REFERENCES core.workspace (id),
  key          text NOT NULL CONSTRAINT idempotency_key CHECK (length(key) BETWEEN 1 AND 255),
  user_id      uuid REFERENCES core.app_user (id),
  request_hash bytea NOT NULL,
  status       smallint CONSTRAINT idempotency_status CHECK (status BETWEEN 100 AND 599),
  body         jsonb,
  created_at   timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (workspace_id, key)
)
"""
RATE_LIMIT = """
CREATE TABLE core.rate_limit (
  bucket       text NOT NULL CONSTRAINT rate_limit_bucket CHECK (length(bucket) > 0),
  window_start timestamptz NOT NULL,
  count        integer NOT NULL DEFAULT 0 CONSTRAINT rate_limit_count CHECK (count >= 0),
  PRIMARY KEY (bucket, window_start)
)
"""

UPGRADE = [
    IDEMPOTENCY,
    "CREATE INDEX idempotency_created ON core.idempotency (created_at)",
    *secure_tenant_table("core.idempotency", support_read=False),
    RATE_LIMIT,
    "CREATE INDEX rate_limit_window ON core.rate_limit (window_start)",
    "GRANT SELECT, INSERT, UPDATE, DELETE ON core.rate_limit TO cs_app",
]
DOWNGRADE = ["DROP TABLE core.rate_limit", "DROP TABLE core.idempotency"]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# MVP-2: stored answers to repeated POSTs, per workspace and hidden from support; request counters.
