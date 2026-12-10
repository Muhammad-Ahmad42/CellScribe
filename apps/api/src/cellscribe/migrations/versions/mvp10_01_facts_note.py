from alembic import op

from cellscribe.core.db.rls import secure_tenant_table

revision = "mvp10_01"
down_revision = "mvp9_03"
branch_labels = None
depends_on = None

FACTS_PACKET = """
CREATE TABLE ai.facts_packet (
  id             uuid PRIMARY KEY,
  workspace_id   uuid NOT NULL,
  issue_id       uuid,
  report_id      uuid,
  facts          jsonb NOT NULL,
  hash           text NOT NULL CONSTRAINT facts_packet_hash CHECK (length(hash) > 0),
  schema_version smallint NOT NULL DEFAULT 1,
  created_at     timestamptz NOT NULL DEFAULT now(),
  removed_at     timestamptz,
  CONSTRAINT facts_packet_owner CHECK (num_nonnulls(issue_id, report_id) = 1),
  CONSTRAINT facts_packet_in_workspace UNIQUE (workspace_id, id),
  CONSTRAINT facts_packet_issue FOREIGN KEY (workspace_id, issue_id)
    REFERENCES analysis.issue (workspace_id, id),
  CONSTRAINT facts_packet_report FOREIGN KEY (workspace_id, report_id)
    REFERENCES delivery.report (workspace_id, id)
)
"""
NOTE = """
CREATE TABLE ai.note (
  id              uuid PRIMARY KEY,
  workspace_id    uuid NOT NULL,
  issue_id        uuid NOT NULL,
  facts_packet_id uuid,
  none_reason     text,
  version         integer NOT NULL DEFAULT 1 CONSTRAINT note_version CHECK (version > 0),
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT note_written CHECK ((facts_packet_id IS NULL) <> (none_reason IS NULL)),
  CONSTRAINT note_once UNIQUE (workspace_id, issue_id),
  CONSTRAINT note_in_workspace UNIQUE (workspace_id, id),
  CONSTRAINT note_issue FOREIGN KEY (workspace_id, issue_id) REFERENCES analysis.issue (workspace_id, id),
  CONSTRAINT note_facts FOREIGN KEY (workspace_id, facts_packet_id)
    REFERENCES ai.facts_packet (workspace_id, id)
)
"""
NOTE_VERSION = """
CREATE TABLE ai.note_version (
  workspace_id uuid NOT NULL,
  note_id      uuid NOT NULL,
  version      integer NOT NULL CONSTRAINT note_version_number CHECK (version > 0),
  body         jsonb NOT NULL,
  content_hash text NOT NULL CONSTRAINT note_version_hash CHECK (length(content_hash) > 0),
  written_kind text NOT NULL
               CONSTRAINT note_version_kind CHECK (written_kind IN ('model', 'fallback', 'person')),
  written_by   uuid REFERENCES core.app_user (id),
  actions      jsonb NOT NULL DEFAULT '[]',
  created_at   timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (note_id, version),
  CONSTRAINT note_version_author CHECK ((written_kind = 'person') = (written_by IS NOT NULL)),
  CONSTRAINT note_version_note FOREIGN KEY (workspace_id, note_id) REFERENCES ai.note (workspace_id, id)
)
"""
NUMBER_CHECK = """
CREATE TABLE ai.number_check (
  id           uuid PRIMARY KEY,
  workspace_id uuid NOT NULL,
  note_id      uuid NOT NULL,
  attempt      smallint NOT NULL CONSTRAINT number_check_attempt CHECK (attempt > 0),
  matched      smallint NOT NULL CONSTRAINT number_check_matched CHECK (matched >= 0),
  total        smallint NOT NULL,
  passed       boolean NOT NULL,
  mismatches   jsonb NOT NULL DEFAULT '[]',
  checked_at   timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT number_check_counts CHECK (matched <= total),
  CONSTRAINT number_check_once UNIQUE (workspace_id, note_id, attempt),
  CONSTRAINT number_check_note FOREIGN KEY (workspace_id, note_id) REFERENCES ai.note (workspace_id, id)
)
"""

UPGRADE = [
    FACTS_PACKET,
    *secure_tenant_table("ai.facts_packet", privileges=("SELECT", "INSERT", "UPDATE")),
    NOTE,
    *secure_tenant_table("ai.note", privileges=("SELECT", "INSERT", "UPDATE")),
    NOTE_VERSION,
    *secure_tenant_table("ai.note_version", privileges=("SELECT", "INSERT")),
    NUMBER_CHECK,
    *secure_tenant_table("ai.number_check", privileges=("SELECT", "INSERT")),
]
DOWNGRADE = [
    "DROP TABLE ai.number_check",
    "DROP TABLE ai.note_version",
    "DROP TABLE ai.note",
    "DROP TABLE ai.facts_packet",
]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# MVP-10: facts packets with their hash, notes with every written version, and the number checker's results.
