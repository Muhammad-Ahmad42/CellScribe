from alembic import op

from cellscribe.core.db.definer import hand_to_definer

revision = "p55_05"
down_revision = "p55_04"
branch_labels = None
depends_on = None

SIGNATURE = "core.enqueue_due_approval_sweeps()"
SWEEPS = """
CREATE FUNCTION core.enqueue_due_approval_sweeps() RETURNS integer
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_workspace uuid;
  v_made integer := 0;
BEGIN
  FOR v_workspace IN
    SELECT DISTINCT a.workspace_id FROM workflow.approval a
     WHERE a.status = 'pending'
       AND (a.expires_at <= now() OR (a.remind_at <= now() AND a.reminded_at IS NULL))
  LOOP
    PERFORM core.insert_job(v_workspace, v_workspace::text, 'approval_sweep', '{}'::jsonb,
                            'approval_sweep:' || to_char(date_trunc('minute', now()), 'YYYYMMDDHH24MI'),
                                now());
    v_made := v_made + 1;
  END LOOP;
  RETURN v_made;
END $$
"""


def upgrade() -> None:
    op.execute("GRANT SELECT ON workflow.approval TO cs_definer")
    op.execute(SWEEPS)
    for statement in hand_to_definer(SIGNATURE, ["cs_scheduler"]):
        op.execute(statement)


def downgrade() -> None:
    op.execute(f"DROP FUNCTION {SIGNATURE}")
    op.execute("REVOKE SELECT ON workflow.approval FROM cs_definer")


# Batch 5.5: the scheduler's definer that enqueues one approval sweep per workspace with something due.
