from alembic import op

from cellscribe.core.db.rls import secure_tenant_table
from cellscribe.core.db.values import AUTONOMY_LEVELS, DRAFT_KINDS, EMAIL_TYPES, sql_list

revision = "mvp11_02"
down_revision = "mvp11_01"
branch_labels = None
depends_on = None

DRAFT = f"""
CREATE TABLE agent.draft (
  id                 uuid PRIMARY KEY,
  workspace_id       uuid NOT NULL,
  run_id             uuid NOT NULL,
  draft_version      integer NOT NULL CONSTRAINT draft_version CHECK (draft_version > 0),
  kind               text NOT NULL CONSTRAINT draft_kind CHECK (kind IN ({sql_list(DRAFT_KINDS)})),
  recipient_list_ids uuid[] NOT NULL DEFAULT '{{}}',
  subject            text,
  body               jsonb NOT NULL,
  facts_packet_id    uuid,
  number_check       jsonb,
  content_hash       text NOT NULL CONSTRAINT draft_hash CHECK (length(content_hash) > 0),
  written_kind       text NOT NULL CONSTRAINT draft_written_kind CHECK (written_kind IN ('agent', 'person')),
  written_by         uuid REFERENCES core.app_user (id),
  created_at         timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT draft_author CHECK ((written_kind = 'person') = (written_by IS NOT NULL)),
  CONSTRAINT draft_once UNIQUE (run_id, draft_version),
  CONSTRAINT draft_in_workspace UNIQUE (workspace_id, id),
  CONSTRAINT draft_run FOREIGN KEY (workspace_id, run_id) REFERENCES agent.agent_run (workspace_id, id),
  CONSTRAINT draft_facts FOREIGN KEY (workspace_id, facts_packet_id)
    REFERENCES ai.facts_packet (workspace_id, id)
)
"""
SETTING = f"""
CREATE TABLE agent.setting (
  workspace_id     uuid PRIMARY KEY REFERENCES core.workspace (id),
  confidence_floor smallint NOT NULL DEFAULT 70 CONSTRAINT setting_confidence_floor
                   CHECK (confidence_floor BETWEEN 50 AND 95 AND confidence_floor % 5 = 0),
  autonomy         text NOT NULL DEFAULT 'observe'
                   CONSTRAINT setting_autonomy CHECK (autonomy IN ({sql_list(AUTONOMY_LEVELS)})),
  max_tool_calls   smallint NOT NULL DEFAULT 12 CONSTRAINT setting_tool_calls CHECK (max_tool_calls > 0),
  max_tokens_in    integer NOT NULL DEFAULT 30000 CONSTRAINT setting_tokens_in CHECK (max_tokens_in > 0),
  max_tokens_out   integer NOT NULL DEFAULT 4000 CONSTRAINT setting_tokens_out CHECK (max_tokens_out > 0),
  max_seconds      integer NOT NULL DEFAULT 600 CONSTRAINT setting_seconds CHECK (max_seconds > 0),
  link_allowlist   text[] NOT NULL DEFAULT '{{}}',
  inside_domains   text[] NOT NULL DEFAULT '{{}}',
  updated_by       uuid REFERENCES core.app_user (id),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  version          integer NOT NULL DEFAULT 1
)
"""
RELEASE_RULE = f"""
CREATE TABLE agent.release_rule (
  workspace_id      uuid NOT NULL REFERENCES agent.setting (workspace_id),
  email_type        text NOT NULL
                    CONSTRAINT release_rule_email_type CHECK (email_type IN ({sql_list(EMAIL_TYPES)})),
  rule              text NOT NULL CONSTRAINT release_rule_rule
                    CHECK (rule IN ('send', 'approve', 'hand_over', 'quarantine')),
  reviewer_first    boolean NOT NULL DEFAULT false,
  recipient_list_id uuid,
  PRIMARY KEY (workspace_id, email_type),
  CONSTRAINT release_rule_list FOREIGN KEY (workspace_id, recipient_list_id)
    REFERENCES delivery.recipient_list (workspace_id, id)
)
"""

UPGRADE = [
    DRAFT,
    *secure_tenant_table("agent.draft", privileges=("SELECT", "INSERT"), support_read=False),
    SETTING,
    *secure_tenant_table("agent.setting", privileges=("SELECT", "INSERT", "UPDATE")),
    RELEASE_RULE,
    *secure_tenant_table("agent.release_rule"),
]
DOWNGRADE = ["DROP TABLE agent.release_rule", "DROP TABLE agent.setting", "DROP TABLE agent.draft"]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# MVP-11: typed, versioned reply drafts, the agent's settings and budgets, and each email type's release rule.
