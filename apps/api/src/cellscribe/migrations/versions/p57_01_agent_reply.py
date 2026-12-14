from alembic import op

from cellscribe.core.db.rls import secure_tenant_table
from cellscribe.core.db.values import DRAFT_KINDS, sql_list

revision = "p57_01"
down_revision = "p56_06"
branch_labels = None
depends_on = None

REPLY = f"""
CREATE TABLE agent.reply (
  id           uuid PRIMARY KEY,
  workspace_id uuid NOT NULL,
  run_id       uuid NOT NULL,
  message_id   uuid NOT NULL,
  kind         text NOT NULL CONSTRAINT reply_kind CHECK (kind IN ({sql_list(DRAFT_KINDS)})),
  state        text NOT NULL DEFAULT 'drafted' CONSTRAINT reply_state
               CHECK (state IN ('drafted', 'waiting', 'sending', 'sent', 'failed', 'withdrawn')),
  release      text NOT NULL CONSTRAINT reply_release CHECK (release IN ('on_its_own', 'after_approval')),
  approval_id  uuid,
  version      integer NOT NULL DEFAULT 1 CONSTRAINT reply_version CHECK (version > 0),
  sent_at      timestamptz,
  created_at   timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT reply_sent CHECK ((state = 'sent') = (sent_at IS NOT NULL)),
  CONSTRAINT reply_once UNIQUE (run_id, kind),
  CONSTRAINT reply_in_workspace UNIQUE (workspace_id, id),
  CONSTRAINT reply_run FOREIGN KEY (workspace_id, run_id) REFERENCES agent.agent_run (workspace_id, id),
  CONSTRAINT reply_message FOREIGN KEY (workspace_id, message_id)
    REFERENCES intake.mail_message (workspace_id, id),
  CONSTRAINT reply_approval FOREIGN KEY (workspace_id, approval_id)
    REFERENCES workflow.approval (workspace_id, id)
)
"""
UPGRADE = [
    REPLY,
    "CREATE UNIQUE INDEX reply_one_per_message ON agent.reply (workspace_id, message_id) "
    "WHERE state IN ('sending', 'sent')",
    "CREATE INDEX reply_by_approval ON agent.reply (workspace_id, approval_id) WHERE approval_id IS NOT NULL",
    *secure_tenant_table("agent.reply", privileges=("SELECT", "INSERT", "UPDATE")),
    "ALTER TABLE agent.draft ADD COLUMN reply_id uuid NOT NULL, ADD CONSTRAINT draft_reply "
    "FOREIGN KEY (workspace_id, reply_id) REFERENCES agent.reply (workspace_id, id)",
    "CREATE INDEX draft_by_reply ON agent.draft (workspace_id, reply_id)",
]
DOWNGRADE = [
    "DROP INDEX agent.draft_by_reply",
    "ALTER TABLE agent.draft DROP COLUMN reply_id",
    "DROP TABLE agent.reply",
]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# Batch 5.7: the reply, stable across draft versions, with one sending or sent reply per email.
