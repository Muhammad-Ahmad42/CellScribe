from alembic import op

from cellscribe.core.db.rls import secure_tenant_table

revision = "p52_06"
down_revision = "p52_05"
branch_labels = None
depends_on = None

DUPLICATE = """
CREATE TABLE intake.duplicate (
  id           uuid PRIMARY KEY,
  workspace_id uuid NOT NULL,
  source_id    uuid NOT NULL,
  file_name    text NOT NULL CONSTRAINT duplicate_name CHECK (length(file_name) > 0),
  via          text NOT NULL CONSTRAINT duplicate_via CHECK (via IN ('upload', 'mailbox')),
  received_at  timestamptz NOT NULL DEFAULT now(),
  duplicate_of uuid NOT NULL,
  request_key  text NOT NULL CONSTRAINT duplicate_request_key CHECK (length(request_key) BETWEEN 1 AND 255),
  CONSTRAINT duplicate_once UNIQUE (workspace_id, duplicate_of, request_key),
  CONSTRAINT duplicate_source FOREIGN KEY (workspace_id, source_id)
    REFERENCES intake.source (workspace_id, id),
  CONSTRAINT duplicate_file FOREIGN KEY (workspace_id, duplicate_of) REFERENCES intake.file (workspace_id, id)
)
"""
UPGRADE = [
    DUPLICATE,
    "CREATE INDEX duplicate_by_source ON intake.duplicate (workspace_id, source_id, received_at)",
    "CREATE INDEX duplicate_by_age ON intake.duplicate (received_at)",
    *secure_tenant_table("intake.duplicate", privileges=("SELECT", "INSERT")),
]
DOWNGRADE = ["DROP TABLE intake.duplicate"]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# Batch 5.2: refused duplicate files, kept 90 days, counted once per earlier file and request key.
