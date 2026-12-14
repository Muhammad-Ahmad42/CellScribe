from alembic import op

from cellscribe.core.db.definer import hand_to_definer

revision = "p44_01"
down_revision = "p3_26"
branch_labels = None
depends_on = None

WORKERS = ["cs_app", "cs_scheduler"]

SET_JOB_STEP = """
CREATE FUNCTION core.set_job_step(p_id bigint, p_worker text, p_lock_token uuid, p_step text)
  RETURNS boolean
  LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
  WITH stepped AS (
    UPDATE core.job SET step = p_step, locked_at = now()
     WHERE id = p_id AND locked_by = p_worker AND lock_token = p_lock_token
       AND done_at IS NULL AND failed_at IS NULL
       AND (p_step IS NULL OR p_step ~ '^[a-z][a-z0-9_]{0,63}$')
    RETURNING 1)
  SELECT EXISTS (SELECT 1 FROM stepped)
$$
"""
RELEASE_JOB = """
CREATE FUNCTION core.release_job(p_id bigint, p_worker text, p_lock_token uuid) RETURNS boolean
  LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
  WITH released AS (
    UPDATE core.job
       SET attempts = greatest(attempts - 1, 0), run_after = now(), step = NULL,
           locked_by = NULL, locked_at = NULL, lock_token = NULL
     WHERE id = p_id AND locked_by = p_worker AND lock_token = p_lock_token
       AND done_at IS NULL AND failed_at IS NULL
    RETURNING 1)
  SELECT EXISTS (SELECT 1 FROM released)
$$
"""
FUNCTIONS = {
    "core.set_job_step(bigint, text, uuid, text)": SET_JOB_STEP,
    "core.release_job(bigint, text, uuid)": RELEASE_JOB,
}


def upgrade() -> None:
    for signature, body in FUNCTIONS.items():
        op.execute(body)
        for statement in hand_to_definer(signature, WORKERS):
            op.execute(statement)


def downgrade() -> None:
    for signature in reversed(list(FUNCTIONS)):
        op.execute(f"DROP FUNCTION {signature}")


# Batch 4.4: a lock holder names its job's step, or hands the job back on shutdown with its attempt back.
