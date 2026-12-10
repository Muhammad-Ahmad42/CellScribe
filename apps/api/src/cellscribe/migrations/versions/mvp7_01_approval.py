from alembic import op

from cellscribe.core.db.rls import secure_tenant_table
from cellscribe.core.db.values import APPROVAL_SUBJECT_TYPES, sql_list

revision = "mvp7_01"
down_revision = "mvp6_04"
branch_labels = None
depends_on = None

SUBJECT_TYPES = sql_list(APPROVAL_SUBJECT_TYPES)

APPROVAL = f"""
CREATE TABLE workflow.approval (
  id           uuid PRIMARY KEY,
  workspace_id uuid NOT NULL REFERENCES core.workspace (id),
  subject_type text NOT NULL CONSTRAINT approval_subject_type CHECK (subject_type IN ({SUBJECT_TYPES})),
  subject_id   uuid NOT NULL,
  status       text NOT NULL DEFAULT 'pending'
               CONSTRAINT approval_status CHECK (status IN ('pending', 'decided', 'expired')),
  content_hash text NOT NULL CONSTRAINT approval_content_hash CHECK (length(content_hash) > 0),
  requested_by uuid REFERENCES core.app_user (id),
  requested_at timestamptz NOT NULL DEFAULT now(),
  expires_at   timestamptz,
  decided_by   uuid REFERENCES core.app_user (id),
  decision     text CONSTRAINT approval_decision CHECK (decision IN ('approved', 'edited', 'rejected')),
  reason_code  text,
  comment      text,
  decided_at   timestamptz,
  CONSTRAINT approval_outcome CHECK (
    (status = 'pending' AND decision IS NULL AND decided_by IS NULL AND decided_at IS NULL)
    OR (status = 'decided' AND decision IS NOT NULL AND decided_by IS NOT NULL AND decided_at IS NOT NULL)
    OR (status = 'expired' AND decision IS NULL AND decided_by IS NULL AND decided_at IS NOT NULL)),
  CONSTRAINT approval_reason CHECK (reason_code IS NULL OR decision = 'rejected')
)
"""

UPGRADE = [
    APPROVAL,
    "CREATE UNIQUE INDEX approval_one_pending ON workflow.approval (workspace_id, subject_type, subject_id) "
    "WHERE status = 'pending'",
    "CREATE INDEX approval_open ON workflow.approval (workspace_id, requested_at) WHERE status = 'pending'",
    "CREATE INDEX approval_subject ON workflow.approval (workspace_id, subject_type, subject_id)",
    *secure_tenant_table("workflow.approval", privileges=("SELECT", "INSERT", "UPDATE")),
]
DOWNGRADE = ["DROP TABLE workflow.approval"]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# MVP-7: approvals with status, content hash and the wider subject types; one pending approval per subject.
