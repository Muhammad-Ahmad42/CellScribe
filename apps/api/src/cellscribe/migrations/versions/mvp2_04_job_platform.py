from alembic import op

from cellscribe.core.db.definer import hand_to_definer

revision = "mvp2_04"
down_revision = "mvp2_03"
branch_labels = None
depends_on = None

SWEEP_JOBS = """
CREATE FUNCTION core.sweep_jobs() RETURNS integer
  LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
  WITH dead AS (
    UPDATE core.job
       SET failed_at = now(), last_error = 'lock expired', locked_by = NULL, locked_at = NULL,
           lock_token = NULL
     WHERE done_at IS NULL AND failed_at IS NULL AND attempts >= max_attempts
       AND locked_at < now() - interval '90 seconds'
    RETURNING 1),
  released AS (
    UPDATE core.job SET locked_by = NULL, locked_at = NULL, lock_token = NULL
     WHERE done_at IS NULL AND failed_at IS NULL AND attempts < max_attempts
       AND locked_at < now() - interval '90 seconds'
    RETURNING 1)
  SELECT count(*)::integer FROM dead
$$
"""
WORKSPACE_IDS = """
CREATE FUNCTION core.workspace_ids_for_platform() RETURNS SETOF uuid
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$ SELECT w.id FROM core.workspace w ORDER BY w.id $$
"""
JOB_STATUS = """
CREATE FUNCTION core.job_status(p_ids bigint[])
  RETURNS TABLE (id bigint, kind text, step text, state text, attempts smallint, max_attempts smallint,
                 run_after timestamptz, queued_at timestamptz, started_at timestamptz,
                 failed_at timestamptz)
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
  SELECT j.id, j.kind, j.step,
         CASE WHEN j.done_at IS NOT NULL THEN 'done'
              WHEN j.failed_at IS NOT NULL THEN 'failed'
              WHEN j.locked_at >= now() - interval '90 seconds' THEN 'running'
              ELSE 'waiting' END,
         j.attempts, j.max_attempts, j.run_after, j.created_at, j.locked_at, j.failed_at
    FROM core.job j
   WHERE j.workspace_id = core.current_workspace() AND j.id = ANY (p_ids)
   ORDER BY j.id
$$
"""
FUNCTIONS = {
    "core.sweep_jobs()": (SWEEP_JOBS, ["cs_scheduler"]),
    "core.workspace_ids_for_platform()": (WORKSPACE_IDS, ["cs_scheduler"]),
    "core.job_status(bigint[])": (JOB_STATUS, ["cs_app"]),
}


def upgrade() -> None:
    for signature, (body, roles) in FUNCTIONS.items():
        op.execute(body)
        for statement in hand_to_definer(signature, roles):
            op.execute(statement)


def downgrade() -> None:
    for signature in reversed(list(FUNCTIONS)):
        op.execute(f"DROP FUNCTION {signature}")


# MVP-2: platform job upkeep and fan-out for cs_scheduler; job status of the current workspace for cs_app.
