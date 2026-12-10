from alembic import op

from cellscribe.core.db.rls import secure_tenant_table

revision = "mvp8_02"
down_revision = "mvp8_01"
branch_labels = None
depends_on = None

MESSAGE = """
CREATE TABLE intake.mail_message (
  id                  uuid PRIMARY KEY,
  workspace_id        uuid NOT NULL,
  thread_id           uuid NOT NULL,
  mailbox_id          uuid NOT NULL,
  internet_message_id text NOT NULL,
  from_addr           text NOT NULL,
  received_at         timestamptz NOT NULL,
  auth                jsonb NOT NULL,
  headers             jsonb NOT NULL DEFAULT '{}',
  raw_key             text NOT NULL,
  gate                text CONSTRAINT mail_message_gate CHECK (gate IN ('pass', 'quarantine')),
  gated_at            timestamptz,
  CONSTRAINT mail_message_once UNIQUE (mailbox_id, internet_message_id),
  CONSTRAINT mail_message_in_workspace UNIQUE (workspace_id, id),
  CONSTRAINT mail_message_thread FOREIGN KEY (workspace_id, thread_id)
    REFERENCES intake.mail_thread (workspace_id, id),
  CONSTRAINT mail_message_mailbox FOREIGN KEY (workspace_id, mailbox_id)
    REFERENCES intake.mailbox (workspace_id, id)
)
"""
ATTACHMENT = """
CREATE TABLE intake.attachment (
  id           uuid PRIMARY KEY,
  workspace_id uuid NOT NULL,
  message_id   uuid NOT NULL,
  file_id      uuid,
  name         text NOT NULL,
  media_type   text NOT NULL,
  size_bytes   bigint NOT NULL CONSTRAINT attachment_size CHECK (size_bytes >= 0),
  sha256       bytea NOT NULL CONSTRAINT attachment_sha256 CHECK (octet_length(sha256) = 32),
  scan         text NOT NULL DEFAULT 'not_scanned'
               CONSTRAINT attachment_scan CHECK (scan IN ('not_scanned', 'clean', 'infected')),
  object_key   text,
  CONSTRAINT attachment_in_workspace UNIQUE (workspace_id, id),
  CONSTRAINT attachment_message FOREIGN KEY (workspace_id, message_id)
    REFERENCES intake.mail_message (workspace_id, id),
  CONSTRAINT attachment_file FOREIGN KEY (workspace_id, file_id) REFERENCES intake.file (workspace_id, id)
)
"""
RUN_MESSAGE = """
ALTER TABLE analysis.run ADD CONSTRAINT run_started_by_message FOREIGN KEY (workspace_id, started_by_message)
  REFERENCES intake.mail_message (workspace_id, id)
"""

UPGRADE = [
    MESSAGE,
    "CREATE INDEX mail_message_thread_time ON intake.mail_message (workspace_id, thread_id, received_at)",
    *secure_tenant_table("intake.mail_message", privileges=("SELECT", "INSERT", "UPDATE")),
    ATTACHMENT,
    "CREATE INDEX attachment_by_message ON intake.attachment (workspace_id, message_id)",
    *secure_tenant_table("intake.attachment", privileges=("SELECT", "INSERT", "UPDATE")),
    RUN_MESSAGE,
]
DOWNGRADE = [
    "ALTER TABLE analysis.run DROP CONSTRAINT run_started_by_message",
    "DROP TABLE intake.attachment",
    "DROP TABLE intake.mail_message",
]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# MVP-8: inbound emails with their gate verdict and attachments; a run now names its starting message.
