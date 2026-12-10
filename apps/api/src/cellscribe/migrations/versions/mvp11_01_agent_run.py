from alembic import op

from cellscribe.core.db.rls import secure_tenant_table
from cellscribe.core.db.values import (
    AGENT_RUN_STATES,
    AGENT_TOOLS,
    AUTONOMY_LEVELS,
    EMAIL_TYPES,
    sql_list,
)

revision = "mvp11_01"
down_revision = "mvp10_02"
branch_labels = None
depends_on = None

AGENT_RUN = f"""
CREATE TABLE agent.agent_run (
  id              uuid PRIMARY KEY,
  workspace_id    uuid NOT NULL,
  message_id      uuid NOT NULL,
  attempt         smallint NOT NULL DEFAULT 1 CONSTRAINT agent_run_attempt CHECK (attempt > 0),
  parent_run_id   uuid,
  analysis_run_id uuid,
  assignee_id     uuid REFERENCES core.app_user (id),
  state           text NOT NULL DEFAULT 'classifying'
                  CONSTRAINT agent_run_state CHECK (state IN ({sql_list(AGENT_RUN_STATES)})),
  waiting_on      text
                  CONSTRAINT agent_run_waiting_on CHECK (waiting_on IN ('approval', 'jobs', 'care_agent')),
  autonomy        text NOT NULL
                  CONSTRAINT agent_run_autonomy CHECK (autonomy IN ({sql_list(AUTONOMY_LEVELS)})),
  email_type      text CONSTRAINT agent_run_email_type CHECK (email_type IN ({sql_list(EMAIL_TYPES)})),
  classification  jsonb,
  fields          jsonb,
  tool_calls      smallint NOT NULL DEFAULT 0 CONSTRAINT agent_run_tool_calls CHECK (tool_calls >= 0),
  tokens_in       integer NOT NULL DEFAULT 0 CONSTRAINT agent_run_tokens_in CHECK (tokens_in >= 0),
  tokens_out      integer NOT NULL DEFAULT 0 CONSTRAINT agent_run_tokens_out CHECK (tokens_out >= 0),
  versions        jsonb NOT NULL,
  started_at      timestamptz NOT NULL DEFAULT now(),
  finished_at     timestamptz,
  error           text,
  CONSTRAINT agent_run_waiting CHECK ((state = 'waiting') = (waiting_on IS NOT NULL)),
  CONSTRAINT agent_run_once UNIQUE (message_id, attempt),
  CONSTRAINT agent_run_in_workspace UNIQUE (workspace_id, id),
  CONSTRAINT agent_run_message FOREIGN KEY (workspace_id, message_id)
    REFERENCES intake.mail_message (workspace_id, id),
  CONSTRAINT agent_run_parent FOREIGN KEY (workspace_id, parent_run_id)
    REFERENCES agent.agent_run (workspace_id, id),
  CONSTRAINT agent_run_analysis FOREIGN KEY (workspace_id, analysis_run_id)
    REFERENCES analysis.run (workspace_id, id)
)
"""
TOOL_CALL = f"""
CREATE TABLE agent.tool_call (
  id             uuid PRIMARY KEY,
  workspace_id   uuid NOT NULL,
  run_id         uuid NOT NULL,
  position       smallint NOT NULL CONSTRAINT tool_call_position CHECK (position > 0),
  tool           text NOT NULL CONSTRAINT tool_call_tool CHECK (tool IN ({sql_list(AGENT_TOOLS)})),
  access         text NOT NULL
                 CONSTRAINT tool_call_access CHECK (access IN ('read', 'internal_write', 'external_write')),
  schema_version text NOT NULL,
  input          jsonb NOT NULL,
  output         jsonb,
  input_summary  text,
  output_summary text,
  state          text NOT NULL DEFAULT 'running'
                 CONSTRAINT tool_call_state CHECK (state IN ('waiting', 'running', 'done', 'failed')),
  started_at     timestamptz NOT NULL DEFAULT now(),
  finished_at    timestamptz,
  duration_ms    integer CONSTRAINT tool_call_duration CHECK (duration_ms >= 0),
  CONSTRAINT tool_call_once UNIQUE (run_id, position),
  CONSTRAINT tool_call_run FOREIGN KEY (workspace_id, run_id) REFERENCES agent.agent_run (workspace_id, id)
)
"""

UPGRADE = [
    AGENT_RUN,
    "CREATE INDEX agent_run_open ON agent.agent_run (workspace_id, state) WHERE finished_at IS NULL",
    *secure_tenant_table("agent.agent_run", privileges=("SELECT", "INSERT", "UPDATE")),
    TOOL_CALL,
    *secure_tenant_table("agent.tool_call", privileges=("SELECT", "INSERT", "UPDATE")),
]
DOWNGRADE = ["DROP TABLE agent.tool_call", "DROP TABLE agent.agent_run"]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# MVP-11: agent runs, one per email and attempt, with their states and budgets, and the tools each called.
