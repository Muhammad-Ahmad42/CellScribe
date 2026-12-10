from alembic import op

from cellscribe.core.db.rls import secure_tenant_table

revision = "mvp10_02"
down_revision = "mvp10_01"
branch_labels = None
depends_on = None

LABEL = """
CREATE TABLE ai.label (
  id               uuid PRIMARY KEY,
  workspace_id     uuid NOT NULL,
  issue_id         uuid NOT NULL,
  note_id          uuid,
  cause_code       text,
  verdict          text NOT NULL
                   CONSTRAINT label_verdict CHECK (verdict IN ('accepted', 'rejected', 'not_sure')),
  right_cause_code text,
  note             text CONSTRAINT label_note CHECK (length(note) <= 500),
  labelled_by      uuid NOT NULL REFERENCES core.app_user (id),
  created_at       timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT label_subject CHECK (num_nonnulls(cause_code, note_id) = 1),
  CONSTRAINT label_issue FOREIGN KEY (workspace_id, issue_id) REFERENCES analysis.issue (workspace_id, id),
  CONSTRAINT label_note_link FOREIGN KEY (workspace_id, note_id) REFERENCES ai.note (workspace_id, id)
)
"""
MODEL_CALL = """
CREATE TABLE ai.model_call (
  id             uuid PRIMARY KEY,
  workspace_id   uuid NOT NULL REFERENCES core.workspace (id),
  purpose        text NOT NULL CONSTRAINT model_call_purpose CHECK (length(purpose) > 0),
  provider       text NOT NULL,
  model          text NOT NULL,
  model_version  text,
  prompt_version text NOT NULL,
  outcome        text NOT NULL CONSTRAINT model_call_outcome CHECK (outcome IN ('ok', 'error', 'timeout')),
  tokens_in      integer NOT NULL DEFAULT 0 CONSTRAINT model_call_tokens_in CHECK (tokens_in >= 0),
  tokens_out     integer NOT NULL DEFAULT 0 CONSTRAINT model_call_tokens_out CHECK (tokens_out >= 0),
  latency_ms     integer CONSTRAINT model_call_latency CHECK (latency_ms >= 0),
  cost           numeric(12, 6) CONSTRAINT model_call_cost CHECK (cost >= 0),
  note_id        uuid,
  agent_run_id   uuid,
  prompt_text    text,
  output_text    text,
  text_removed_at timestamptz,
  created_at     timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT model_call_note FOREIGN KEY (workspace_id, note_id) REFERENCES ai.note (workspace_id, id)
)
"""
ACTION = """
CREATE TABLE ai.action (
  id           uuid NOT NULL,
  version      integer NOT NULL CONSTRAINT action_version CHECK (version > 0),
  workspace_id uuid NOT NULL REFERENCES core.workspace (id),
  cause_code   text NOT NULL CONSTRAINT action_cause_code CHECK (length(cause_code) > 0),
  title        text NOT NULL CONSTRAINT action_title CHECK (length(title) > 0),
  owner        text,
  reference    text,
  hints        jsonb NOT NULL DEFAULT '[]',
  written_by   uuid REFERENCES core.app_user (id),
  written_at   timestamptz NOT NULL DEFAULT now(),
  retired_at   timestamptz,
  retired_by   uuid REFERENCES core.app_user (id),
  PRIMARY KEY (id, version),
  CONSTRAINT action_retired CHECK (retired_by IS NULL OR retired_at IS NOT NULL),
  CONSTRAINT action_in_workspace UNIQUE (workspace_id, id, version)
)
"""

UPGRADE = [
    LABEL,
    "CREATE INDEX label_by_issue ON ai.label (workspace_id, issue_id, created_at)",
    *secure_tenant_table("ai.label", privileges=("SELECT", "INSERT")),
    MODEL_CALL,
    "CREATE INDEX model_call_day ON ai.model_call (workspace_id, created_at)",
    *secure_tenant_table("ai.model_call", privileges=("SELECT", "INSERT", "UPDATE"), support_read=False),
    ACTION,
    "CREATE INDEX action_by_cause ON ai.action (workspace_id, cause_code) WHERE retired_at IS NULL",
    *secure_tenant_table("ai.action", privileges=("SELECT", "INSERT")),
    "GRANT UPDATE (retired_at, retired_by) ON ai.action TO cs_app",
]
DOWNGRADE = ["DROP TABLE ai.action", "DROP TABLE ai.model_call", "DROP TABLE ai.label"]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# MVP-10: cause and note labels, model calls with their 90-day text, and the versioned action library.
