from alembic import op

from cellscribe.core.db.definer import hand_to_definer

revision = "p51_06"
down_revision = "p51_05"
branch_labels = None
depends_on = None

JOB_SUBJECTS = """
CREATE FUNCTION core.job_subjects(p_ids bigint[])
  RETURNS TABLE (id bigint, kind text, ids jsonb)
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
  SELECT j.id, j.kind,
         CASE WHEN jsonb_typeof(j.payload) = 'object' THEN coalesce(
           (SELECT jsonb_object_agg(e.key, e.value) FROM jsonb_each_text(j.payload) e
             WHERE e.key ~ '^[a-z][a-z_]{0,40}_id$'
               AND e.value ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'), '{}')
         ELSE '{}' END
    FROM core.job j
   WHERE j.workspace_id = core.current_workspace() AND j.id = ANY (p_ids) AND cardinality(p_ids) <= 201
   ORDER BY j.id
$$
"""
DEFER_JOB = """
CREATE FUNCTION core.defer_job(p_id bigint, p_worker text, p_lock_token uuid, p_seconds integer)
  RETURNS boolean
  LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
  WITH deferred AS (
    UPDATE core.job
       SET attempts = greatest(attempts - 1, 0),
           run_after = now() + make_interval(secs => least(greatest(coalesce(p_seconds, 60), 1), 3600)),
           locked_by = NULL, locked_at = NULL, lock_token = NULL
     WHERE id = p_id AND locked_by = p_worker AND lock_token = p_lock_token
       AND done_at IS NULL AND failed_at IS NULL
    RETURNING 1)
  SELECT EXISTS (SELECT 1 FROM deferred)
$$
"""
FUNCTIONS = {
    "core.job_subjects(bigint[])": (JOB_SUBJECTS, ["cs_app"]),
    "core.defer_job(bigint, text, uuid, integer)": (DEFER_JOB, ["cs_app", "cs_scheduler"]),
}


def upgrade() -> None:
    for signature, (body, roles) in FUNCTIONS.items():
        op.execute(body)
        for statement in hand_to_definer(signature, roles):
            op.execute(statement)


def downgrade() -> None:
    for signature in reversed(list(FUNCTIONS)):
        op.execute(f"DROP FUNCTION {signature}")


# Batch 5.1: the payload IDs of the workspace's jobs (B121), and a job put off without using an attempt.
