from alembic import op

from cellscribe.core.db.audit import append_only, refuse_if_rows
from cellscribe.core.db.rls import secure_tenant_table

revision = "p3_02"
down_revision = "p3_01"
branch_labels = None
depends_on = None

EVENT = """
CREATE TABLE audit.event (
  workspace_id uuid NOT NULL REFERENCES core.workspace (id),
  seq          bigint NOT NULL,
  at           timestamptz NOT NULL DEFAULT clock_timestamp(),
  actor        text NOT NULL CONSTRAINT event_actor CHECK (length(actor) > 0),
  action       text NOT NULL CONSTRAINT event_action CHECK (length(action) > 0),
  target       text NOT NULL,
  detail       jsonb NOT NULL DEFAULT '{}',
  prev_hash    bytea NOT NULL,
  hash         bytea NOT NULL,
  PRIMARY KEY (workspace_id, seq)
)
"""

UPGRADE = [
    EVENT,
    "CREATE INDEX event_actor ON audit.event (workspace_id, actor)",
    "CREATE INDEX event_at ON audit.event (workspace_id, at)",
    *append_only("audit.event", "workspace_id"),
    *secure_tenant_table("audit.event", privileges=("SELECT", "INSERT")),
]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in [*refuse_if_rows(["audit.event"]), "DROP TABLE audit.event"]:
        op.execute(statement)


# The workspace audit chain: append-only for every login, cs_app selects and inserts; no downgrade with rows.
