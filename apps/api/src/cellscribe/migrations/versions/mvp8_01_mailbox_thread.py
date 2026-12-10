from alembic import op

from cellscribe.core.db.rls import secure_tenant_table
from cellscribe.core.db.values import EMAIL_TYPES, sql_list

revision = "mvp8_01"
down_revision = "mvp4_03"
branch_labels = None
depends_on = None

MAILBOX = """
CREATE TABLE intake.mailbox (
  id           uuid PRIMARY KEY,
  workspace_id uuid NOT NULL REFERENCES core.workspace (id),
  kind         text NOT NULL DEFAULT 'routing'
               CONSTRAINT mailbox_kind CHECK (kind IN ('routing', 'graph', 'gmail', 'imap')),
  address      text NOT NULL CONSTRAINT mailbox_address CHECK (length(address) BETWEEN 3 AND 254),
  display_name text CONSTRAINT mailbox_display_name
               CHECK (length(display_name) BETWEEN 1 AND 64 AND display_name !~ '[[:cntrl:]"''<>@]'),
  state        text NOT NULL DEFAULT 'connected'
               CONSTRAINT mailbox_state CHECK (state IN ('connected', 'paused', 'disconnected')),
  state_since  timestamptz NOT NULL DEFAULT now(),
  sync_cursor  text,
  renew_by     timestamptz,
  secret_ref   text,
  created_at   timestamptz NOT NULL DEFAULT now(),
  version      integer NOT NULL DEFAULT 1,
  CONSTRAINT mailbox_in_workspace UNIQUE (workspace_id, id)
)
"""
THREAD = f"""
CREATE TABLE intake.mail_thread (
  id           uuid PRIMARY KEY,
  workspace_id uuid NOT NULL,
  mailbox_id   uuid NOT NULL,
  thread_key   text NOT NULL,
  subject      text,
  email_type   text CONSTRAINT mail_thread_email_type CHECK (email_type IN ({sql_list(EMAIL_TYPES)})),
  created_at   timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT mail_thread_key UNIQUE (mailbox_id, thread_key),
  CONSTRAINT mail_thread_in_workspace UNIQUE (workspace_id, id),
  CONSTRAINT mail_thread_mailbox FOREIGN KEY (workspace_id, mailbox_id)
    REFERENCES intake.mailbox (workspace_id, id)
)
"""
SOURCE_MAILBOX = """
ALTER TABLE intake.source ADD CONSTRAINT source_mailbox FOREIGN KEY (workspace_id, mailbox_id)
  REFERENCES intake.mailbox (workspace_id, id)
"""

UPGRADE = [
    MAILBOX,
    "CREATE UNIQUE INDEX mailbox_address_once ON intake.mailbox (lower(address))",
    *secure_tenant_table("intake.mailbox", privileges=("SELECT", "INSERT", "UPDATE"), support_read=False),
    "GRANT SELECT ON intake.mailbox TO cs_definer",
    SOURCE_MAILBOX,
    THREAD,
    *secure_tenant_table("intake.mail_thread", privileges=("SELECT", "INSERT", "UPDATE")),
]
DOWNGRADE = [
    "DROP TABLE intake.mail_thread",
    "ALTER TABLE intake.source DROP CONSTRAINT source_mailbox",
    "DROP TABLE intake.mailbox",
]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# MVP-8: mailboxes, one receiving address each, hidden from support, and mail threads with no case link (P8).
