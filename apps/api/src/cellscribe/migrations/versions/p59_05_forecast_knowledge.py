from alembic import op

from cellscribe.core.db.rls import secure_tenant_table

revision = "p59_05"
down_revision = "p59_04"
branch_labels = None
depends_on = None

FORECAST = """
CREATE TABLE analysis.forecast (
  id               uuid PRIMARY KEY,
  workspace_id     uuid NOT NULL REFERENCES core.workspace (id),
  cell_id          integer NOT NULL,
  slot             smallint NOT NULL,
  for_day          date NOT NULL,
  risk             real NOT NULL CONSTRAINT forecast_risk CHECK (risk BETWEEN 0 AND 1),
  days_to_limit    smallint,
  model_version_id uuid,
  created_at       timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT forecast_once UNIQUE (workspace_id, cell_id, slot, for_day),
  CONSTRAINT forecast_cell FOREIGN KEY (workspace_id, cell_id) REFERENCES net.cell (workspace_id, id)
)
"""
KB_DOCUMENT = """
CREATE TABLE ai.kb_document (
  id             uuid PRIMARY KEY,
  workspace_id   uuid NOT NULL REFERENCES core.workspace (id),
  title          text NOT NULL CONSTRAINT kb_document_title CHECK (length(title) > 0),
  kind           text NOT NULL CONSTRAINT kb_document_kind
                      CHECK (kind IN ('runbook', 'vendor_guide', 'past_report', 'other')),
  file_id        uuid,
  content_sha256 bytea NOT NULL,
  status         text NOT NULL DEFAULT 'processing' CONSTRAINT kb_document_status
                      CHECK (status IN ('processing', 'ready', 'failed')),
  chunk_count    integer NOT NULL DEFAULT 0,
  created_by     uuid REFERENCES core.app_user (id),
  created_at     timestamptz NOT NULL DEFAULT now(),
  deleted_at     timestamptz,
  CONSTRAINT kb_document_in_workspace UNIQUE (workspace_id, id)
)
"""
KB_CHUNK = """
CREATE TABLE ai.kb_chunk (
  id           uuid PRIMARY KEY,
  workspace_id uuid NOT NULL REFERENCES core.workspace (id),
  document_id  uuid NOT NULL,
  ordinal      integer NOT NULL CONSTRAINT kb_chunk_ordinal CHECK (ordinal >= 0),
  content      text NOT NULL,
  embedding    vector(768) NOT NULL,
  CONSTRAINT kb_chunk_once UNIQUE (document_id, ordinal),
  CONSTRAINT kb_chunk_document FOREIGN KEY (workspace_id, document_id)
    REFERENCES ai.kb_document (workspace_id, id) ON DELETE CASCADE
)
"""
QUESTION = """
CREATE TABLE ai.question (
  id           uuid PRIMARY KEY,
  workspace_id uuid NOT NULL REFERENCES core.workspace (id),
  asked_by     uuid NOT NULL REFERENCES core.app_user (id),
  text         text NOT NULL CONSTRAINT question_text CHECK (length(text) > 0),
  answer       text,
  state        text NOT NULL DEFAULT 'answered' CONSTRAINT question_state
                    CHECK (state IN ('answered', 'refused')),
  sources      jsonb NOT NULL DEFAULT '[]',
  created_at   timestamptz NOT NULL DEFAULT now()
)
"""
UPGRADE = [
    FORECAST,
    "CREATE INDEX forecast_day ON analysis.forecast (workspace_id, for_day, risk DESC)",
    *secure_tenant_table("analysis.forecast"),
    KB_DOCUMENT,
    *secure_tenant_table("ai.kb_document"),
    KB_CHUNK,
    "CREATE INDEX kb_chunk_vector ON ai.kb_chunk USING hnsw (embedding vector_cosine_ops)",
    *secure_tenant_table("ai.kb_chunk"),
    QUESTION,
    "CREATE INDEX question_by_user ON ai.question (workspace_id, asked_by, created_at DESC)",
    *secure_tenant_table("ai.question"),
]
DOWNGRADE = [
    "DROP TABLE ai.question",
    "DROP TABLE ai.kb_chunk",
    "DROP TABLE ai.kb_document",
    "DROP TABLE analysis.forecast",
]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# Batch 5.9 forecast and knowledge: capacity forecasts, knowledge documents, vector chunks, questions.
