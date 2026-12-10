from alembic import op

from cellscribe.core.db.rls import secure_tenant_table

revision = "mvp4_01"
down_revision = "mvp7_02"
branch_labels = None
depends_on = None

SOURCE = """
CREATE TABLE intake.source (
  id             uuid PRIMARY KEY,
  workspace_id   uuid NOT NULL REFERENCES core.workspace (id),
  kind           text NOT NULL CONSTRAINT source_kind CHECK (kind IN ('mailbox', 'upload')),
  name           text NOT NULL CONSTRAINT source_name CHECK (length(name) > 0),
  mailbox_id     uuid,
  matching       jsonb NOT NULL DEFAULT '{}',
  usual_arrival  time,
  expected_daily integer CONSTRAINT source_expected_daily CHECK (expected_daily >= 0),
  last_test      jsonb,
  paused_at      timestamptz,
  paused_by      uuid REFERENCES core.app_user (id),
  created_at     timestamptz NOT NULL DEFAULT now(),
  version        integer NOT NULL DEFAULT 1,
  CONSTRAINT source_mailbox_kind CHECK (mailbox_id IS NULL OR kind = 'mailbox'),
  CONSTRAINT source_paused CHECK (paused_by IS NULL OR paused_at IS NOT NULL),
  CONSTRAINT source_in_workspace UNIQUE (workspace_id, id)
)
"""
COLUMN_MAP = """
CREATE TABLE kpi.column_map (
  id           uuid PRIMARY KEY,
  workspace_id uuid NOT NULL,
  source_id    uuid NOT NULL,
  version      integer NOT NULL CONSTRAINT column_map_version CHECK (version > 0),
  vendor_pack  text CONSTRAINT column_map_vendor_pack CHECK (vendor_pack ~ '^[a-z0-9]+(_[a-z0-9]+)*$'),
  columns      jsonb NOT NULL,
  saved_by     uuid REFERENCES core.app_user (id),
  saved_at     timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT column_map_once UNIQUE (workspace_id, source_id, version),
  CONSTRAINT column_map_in_workspace UNIQUE (workspace_id, id),
  CONSTRAINT column_map_source FOREIGN KEY (workspace_id, source_id)
    REFERENCES intake.source (workspace_id, id)
)
"""

UPGRADE = [
    SOURCE,
    *secure_tenant_table("intake.source", privileges=("SELECT", "INSERT", "UPDATE")),
    COLUMN_MAP,
    *secure_tenant_table("kpi.column_map", privileges=("SELECT", "INSERT")),
]
DOWNGRADE = ["DROP TABLE kpi.column_map", "DROP TABLE intake.source"]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# MVP-4: KPI sources with their arrival time and last test, and their column maps, one row per version.
