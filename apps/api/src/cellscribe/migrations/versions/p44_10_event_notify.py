from alembic import op

revision = "p44_10"
down_revision = "p44_09"
branch_labels = None
depends_on = None

NOTIFY_EVENT = """
CREATE FUNCTION core.notify_event() RETURNS trigger
  LANGUAGE plpgsql SET search_path = pg_catalog, pg_temp
AS $$
BEGIN
  PERFORM pg_notify('cellscribe_events', NEW.workspace_id::text || ':' || NEW.id::text);
  RETURN NULL;
END $$
"""
TRIGGER = (
    "CREATE TRIGGER event_outbox_notify AFTER INSERT ON core.event_outbox "
    "FOR EACH ROW EXECUTE FUNCTION core.notify_event()"
)

UPGRADE = [NOTIFY_EVENT, "REVOKE ALL ON FUNCTION core.notify_event() FROM PUBLIC", TRIGGER]
DOWNGRADE = [
    "DROP TRIGGER event_outbox_notify ON core.event_outbox",
    "DROP FUNCTION core.notify_event()",
]


def upgrade() -> None:
    for statement in UPGRADE:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE:
        op.execute(statement)


# Batch 4.4 part b: each outbox row raises a NOTIFY that carries only its workspace and its ID, on commit.
