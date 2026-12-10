from alembic import op

from cellscribe.core.db.rls import secure_tenant_table

revision = "mvp9_01"
down_revision = "mvp8_04"
branch_labels = None
depends_on = None

CHANGE_STATES = "'pending', 'applied', 'rejected', 'expired', 'withdrawn'"

RECIPIENT_LIST = """
CREATE TABLE delivery.recipient_list (
  id           uuid PRIMARY KEY,
  workspace_id uuid NOT NULL REFERENCES core.workspace (id),
  name         text NOT NULL CONSTRAINT recipient_list_name CHECK (length(name) BETWEEN 2 AND 80),
  kind         text NOT NULL CONSTRAINT recipient_list_kind CHECK (kind IN ('internal', 'external')),
  status       text NOT NULL DEFAULT 'waiting_for_approval'
               CONSTRAINT recipient_list_status CHECK (status IN ('approved', 'waiting_for_approval')),
  created_by   uuid REFERENCES core.app_user (id),
  created_at   timestamptz NOT NULL DEFAULT now(),
  version      integer NOT NULL DEFAULT 1,
  CONSTRAINT recipient_list_name_once UNIQUE (workspace_id, name),
  CONSTRAINT recipient_list_in_workspace UNIQUE (workspace_id, id)
)
"""
MEMBER = """
CREATE TABLE delivery.recipient_list_member (
  list_id      uuid NOT NULL,
  workspace_id uuid NOT NULL,
  address      text NOT NULL CONSTRAINT recipient_list_member_address
               CHECK (address = lower(address) AND length(address) BETWEEN 3 AND 254),
  name         text,
  added_at     timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (list_id, address),
  CONSTRAINT recipient_list_member_list FOREIGN KEY (workspace_id, list_id)
    REFERENCES delivery.recipient_list (workspace_id, id)
)
"""
CHANGE = f"""
CREATE TABLE delivery.recipient_list_change (
  id           uuid PRIMARY KEY,
  workspace_id uuid NOT NULL,
  list_id      uuid NOT NULL,
  proposed_by  uuid NOT NULL REFERENCES core.app_user (id),
  base_version integer NOT NULL CONSTRAINT recipient_list_change_base CHECK (base_version > 0),
  change       jsonb NOT NULL,
  content_hash text NOT NULL CONSTRAINT recipient_list_change_hash CHECK (length(content_hash) > 0),
  state        text NOT NULL DEFAULT 'pending'
               CONSTRAINT recipient_list_change_state CHECK (state IN ({CHANGE_STATES})),
  requested_at timestamptz NOT NULL DEFAULT now(),
  closed_at    timestamptz,
  CONSTRAINT recipient_list_change_closed CHECK ((state = 'pending') = (closed_at IS NULL)),
  CONSTRAINT recipient_list_change_in_workspace UNIQUE (workspace_id, id),
  CONSTRAINT recipient_list_change_list FOREIGN KEY (workspace_id, list_id)
    REFERENCES delivery.recipient_list (workspace_id, id)
)
"""

UPGRADE = [
    RECIPIENT_LIST,
    *secure_tenant_table("delivery.recipient_list", privileges=("SELECT", "INSERT", "UPDATE")),
    MEMBER,
    *secure_tenant_table("delivery.recipient_list_member"),
    CHANGE,
    "CREATE UNIQUE INDEX recipient_list_change_one_pending ON delivery.recipient_list_change "
    "(workspace_id, list_id) WHERE state = 'pending'",
    *secure_tenant_table("delivery.recipient_list_change", privileges=("SELECT", "INSERT", "UPDATE")),
]
DOWNGRADE = [
    "DROP TABLE delivery.recipient_list_change",
    "DROP TABLE delivery.recipient_list_member",
    "DROP TABLE delivery.recipient_list",
]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# MVP-9: recipient lists, their approved members and one waiting change per list at a time.
