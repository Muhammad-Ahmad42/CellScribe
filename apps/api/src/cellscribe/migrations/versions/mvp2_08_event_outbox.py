from alembic import op

from cellscribe.core.db.rls import secure_tenant_table

revision = "mvp2_08"
down_revision = "mvp2_07"
branch_labels = None
depends_on = None

EVENT_OUTBOX = """
CREATE TABLE core.event_outbox (
  id            bigint GENERATED ALWAYS AS IDENTITY,
  workspace_id  uuid NOT NULL,
  user_id       uuid,
  created_at    timestamptz NOT NULL DEFAULT now(),
  xact_id       xid8 NOT NULL DEFAULT pg_current_xact_id(),
  type          text NOT NULL CONSTRAINT event_outbox_type CHECK (length(type) > 0),
  resource_type text NOT NULL,
  resource_id   text NOT NULL,
  version       integer,
  PRIMARY KEY (id, created_at)
) PARTITION BY RANGE (created_at)
"""

UPGRADE = [
    EVENT_OUTBOX,
    "CREATE INDEX event_outbox_cursor ON core.event_outbox (workspace_id, xact_id, id)",
    *secure_tenant_table("core.event_outbox", privileges=("SELECT", "INSERT")),
    "SELECT core.create_partitions()",
]
DOWNGRADE = ["DROP TABLE core.event_outbox"]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# MVP-2: the event outbox, append-only for cs_app, partitioned by month with its first partitions made here.
