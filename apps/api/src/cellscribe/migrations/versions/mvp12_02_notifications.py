from alembic import op

from cellscribe.core.db.rls import secure_tenant_table
from cellscribe.core.db.values import NOTIFICATION_KINDS, PREFERENCE_KINDS, sql_list

revision = "mvp12_02"
down_revision = "mvp12_01"
branch_labels = None
depends_on = None

NOTIFICATION = f"""
CREATE TABLE delivery.notification (
  id            uuid PRIMARY KEY,
  workspace_id  uuid NOT NULL REFERENCES core.workspace (id),
  user_id       uuid NOT NULL REFERENCES core.app_user (id),
  kind          text NOT NULL CONSTRAINT notification_kind CHECK (kind IN ({sql_list(NOTIFICATION_KINDS)})),
  resource_type text NOT NULL,
  resource_id   text NOT NULL,
  created_at    timestamptz NOT NULL DEFAULT now(),
  read_at       timestamptz
)
"""
OWN_READ = """
CREATE POLICY notification_own_read ON delivery.notification AS RESTRICTIVE FOR SELECT TO cs_app
  USING (user_id = core.current_user_id())
"""
OWN_UPDATE = """
CREATE POLICY notification_own_update ON delivery.notification AS RESTRICTIVE FOR UPDATE TO cs_app
  USING (user_id = core.current_user_id()) WITH CHECK (user_id = core.current_user_id())
"""
PREFERENCE = f"""
CREATE TABLE delivery.notification_preference (
  workspace_id uuid NOT NULL REFERENCES core.workspace (id),
  user_id      uuid NOT NULL REFERENCES core.app_user (id),
  event_kind   text NOT NULL
               CONSTRAINT notification_preference_kind CHECK (event_kind IN ({sql_list(PREFERENCE_KINDS)})),
  channel      text NOT NULL CONSTRAINT notification_preference_channel CHECK (channel IN ('email', 'chat')),
  enabled      boolean NOT NULL,
  updated_at   timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (workspace_id, user_id, event_kind, channel)
)
"""

UPGRADE = [
    NOTIFICATION,
    "CREATE INDEX notification_inbox ON delivery.notification (workspace_id, user_id, created_at)",
    *secure_tenant_table(
        "delivery.notification", privileges=("SELECT", "INSERT", "UPDATE"), support_read=False
    ),
    OWN_READ,
    OWN_UPDATE,
    PREFERENCE,
    *secure_tenant_table("delivery.notification_preference"),
]
DOWNGRADE = ["DROP TABLE delivery.notification_preference", "DROP TABLE delivery.notification"]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# MVP-12: in-app notifications each person alone reads and marks, and their per-workspace preferences.
