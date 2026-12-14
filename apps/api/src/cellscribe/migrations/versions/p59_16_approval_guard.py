from alembic import op

revision = "p59_16"
down_revision = "p59_15"
branch_labels = None
depends_on = None

GUARD = """
CREATE FUNCTION workflow.guard_approval() RETURNS trigger
  LANGUAGE plpgsql SET search_path = pg_catalog, workflow, pg_temp
AS $$
BEGIN
  IF OLD.status <> 'pending' THEN
    RAISE EXCEPTION 'approval-closed' USING ERRCODE = 'CS409';
  END IF;
  IF (NEW.id, NEW.workspace_id, NEW.subject_type, NEW.subject_id, NEW.requested_by, NEW.requested_at)
     IS DISTINCT FROM (OLD.id, OLD.workspace_id, OLD.subject_type, OLD.subject_id, OLD.requested_by,
                       OLD.requested_at) THEN
    RAISE EXCEPTION 'approval-identity' USING ERRCODE = 'CS409';
  END IF;
  IF NEW.status <> 'pending'
     AND (NEW.content_hash, NEW.expires_at, NEW.remind_at, NEW.reminded_at)
         IS DISTINCT FROM (OLD.content_hash, OLD.expires_at, OLD.remind_at, OLD.reminded_at) THEN
    RAISE EXCEPTION 'approval-hash-moved' USING ERRCODE = 'CS409';
  END IF;
  RETURN NEW;
END $$
"""
SIGNATURE = "workflow.guard_approval()"
TRIGGER = (
    "CREATE TRIGGER approval_guard BEFORE UPDATE ON workflow.approval "
    "FOR EACH ROW EXECUTE FUNCTION workflow.guard_approval()"
)


def upgrade() -> None:
    op.execute(GUARD)
    op.execute(TRIGGER)


def downgrade() -> None:
    op.execute("DROP TRIGGER approval_guard ON workflow.approval")
    op.execute(f"DROP FUNCTION {SIGNATURE}")


# An approval moves only from pending to decided or expired, its hash and reminders change only while pending.
