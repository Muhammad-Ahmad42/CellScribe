from alembic import op

from cellscribe.core.db.definer import hand_to_definer

revision = "p3_06"
down_revision = "p3_05"
branch_labels = None
depends_on = None

SIGNATURE = "core.retry_job(bigint)"
RETRY_JOB = """
CREATE FUNCTION core.retry_job(p_id bigint) RETURNS boolean
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_workspace uuid := core.current_workspace();
  v_job core.job%ROWTYPE;
  v_error text;
BEGIN
  SELECT * INTO v_job FROM core.job j
   WHERE j.id = p_id AND j.workspace_id = v_workspace
     AND j.failed_at IS NOT NULL AND j.done_at IS NULL
   FOR UPDATE;
  IF v_workspace IS NULL OR NOT FOUND THEN
    RETURN false;
  END IF;
  v_error := v_job.last_error;
  UPDATE core.job
     SET attempts = 0, retries = retries + 1, failed_at = NULL, last_error = NULL, run_after = now(),
         locked_by = NULL, locked_at = NULL, lock_token = NULL
   WHERE id = p_id
  RETURNING * INTO v_job;
  PERFORM audit.append_event(v_workspace, 'job.retried', 'job:' || p_id,
                             jsonb_build_object('kind', v_job.kind, 'retries', v_job.retries,
                                                'last_error', left(v_error, 500)));
  RETURN true;
END $$
"""


def upgrade() -> None:
    op.execute(
        "ALTER TABLE core.job ADD COLUMN retries smallint NOT NULL DEFAULT 0 "
        "CONSTRAINT job_retries CHECK (retries >= 0)"
    )
    op.execute(RETRY_JOB)
    for statement in hand_to_definer(SIGNATURE, ["cs_app"]):
        op.execute(statement)


def downgrade() -> None:
    op.execute(f"DROP FUNCTION {SIGNATURE}")
    op.execute("ALTER TABLE core.job DROP COLUMN retries")


# A dead-lettered job of the current workspace goes back in the queue, counted and audited on its chain.
