from alembic import op

from cellscribe.core.db.rls import secure_tenant_table
from cellscribe.core.db.values import HOLD_REASONS, sql_list

revision = "mvp8_03"
down_revision = "mvp8_02"
branch_labels = None
depends_on = None

HOLD = f"""
CREATE TABLE intake.hold (
  id           uuid PRIMARY KEY,
  workspace_id uuid NOT NULL,
  message_id   uuid NOT NULL,
  stage        text NOT NULL CONSTRAINT hold_stage CHECK (stage IN ('gate', 'sorting')),
  reason_codes text[] NOT NULL CONSTRAINT hold_reasons
               CHECK (cardinality(reason_codes) > 0 AND reason_codes <@ ARRAY[{sql_list(HOLD_REASONS)}]),
  held_at      timestamptz NOT NULL DEFAULT now(),
  released_by  uuid REFERENCES core.app_user (id),
  released_at  timestamptz,
  deleted_by   uuid REFERENCES core.app_user (id),
  deleted_at   timestamptz,
  CONSTRAINT hold_one_outcome CHECK (num_nonnulls(released_at, deleted_at) <= 1),
  CONSTRAINT hold_released CHECK (released_by IS NULL OR released_at IS NOT NULL),
  CONSTRAINT hold_deleted CHECK (deleted_by IS NULL OR deleted_at IS NOT NULL),
  CONSTRAINT hold_message FOREIGN KEY (workspace_id, message_id)
    REFERENCES intake.mail_message (workspace_id, id)
)
"""
SENDER_ALLOWLIST = """
CREATE TABLE intake.sender_allowlist (
  id           uuid PRIMARY KEY,
  workspace_id uuid NOT NULL REFERENCES core.workspace (id),
  pattern      text NOT NULL CONSTRAINT sender_allowlist_pattern
               CHECK (pattern = lower(pattern) AND length(pattern) BETWEEN 1 AND 254),
  kind         text NOT NULL CONSTRAINT sender_allowlist_kind CHECK (kind IN ('address', 'domain')),
  note         text CONSTRAINT sender_allowlist_note CHECK (length(note) <= 200),
  added_by     uuid REFERENCES core.app_user (id),
  added_at     timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT sender_allowlist_once UNIQUE (workspace_id, pattern)
)
"""
FILE_RULE = """
CREATE TABLE intake.file_rule (
  workspace_id  uuid NOT NULL REFERENCES core.workspace (id),
  media_type    text NOT NULL,
  allowed       boolean NOT NULL DEFAULT true,
  max_bytes     bigint NOT NULL CONSTRAINT file_rule_max_bytes CHECK (max_bytes BETWEEN 1 AND 52428800),
  max_zip_depth smallint NOT NULL DEFAULT 2 CONSTRAINT file_rule_depth CHECK (max_zip_depth >= 0),
  max_files     smallint NOT NULL DEFAULT 50 CONSTRAINT file_rule_files CHECK (max_files > 0),
  max_ratio     smallint NOT NULL DEFAULT 100 CONSTRAINT file_rule_ratio CHECK (max_ratio > 0),
  version       integer NOT NULL DEFAULT 1,
  PRIMARY KEY (workspace_id, media_type)
)
"""

UPGRADE = [
    HOLD,
    "CREATE UNIQUE INDEX hold_one_open ON intake.hold (workspace_id, message_id) "
    "WHERE released_at IS NULL AND deleted_at IS NULL",
    "CREATE INDEX hold_open ON intake.hold (workspace_id, held_at) "
    "WHERE released_at IS NULL AND deleted_at IS NULL",
    *secure_tenant_table("intake.hold", privileges=("SELECT", "INSERT", "UPDATE")),
    SENDER_ALLOWLIST,
    *secure_tenant_table("intake.sender_allowlist"),
    FILE_RULE,
    *secure_tenant_table("intake.file_rule"),
]
DOWNGRADE = ["DROP TABLE intake.file_rule", "DROP TABLE intake.sender_allowlist", "DROP TABLE intake.hold"]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# MVP-8: the email gate's records: held emails and who released or deleted them, senders and file rules.
