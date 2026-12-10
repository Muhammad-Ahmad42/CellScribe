from alembic import op

from cellscribe.core.db.definer import hand_to_definer

revision = "mvp2_03"
down_revision = "mvp2_02"
branch_labels = None
depends_on = None

WORKERS = ["cs_app", "cs_scheduler"]

CLAIM_JOB = """
CREATE FUNCTION core.claim_job(p_kinds text[], p_worker text)
  RETURNS TABLE (id bigint, kind text, payload jsonb, workspace_id uuid, lock_token uuid)
  LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
  UPDATE core.job j
     SET locked_by = p_worker, locked_at = now(), attempts = j.attempts + 1,
         lock_token = gen_random_uuid(), step = NULL
   WHERE j.id = (
     SELECT c.id FROM core.job c
      WHERE c.kind = ANY (p_kinds) AND c.done_at IS NULL AND c.failed_at IS NULL
        AND c.run_after <= now() AND c.attempts < c.max_attempts
        AND (c.locked_at IS NULL OR c.locked_at < now() - interval '90 seconds')
        AND (c.workspace_id IS NULL) = pg_has_role(session_user, 'cs_scheduler', 'MEMBER')
        AND coalesce(p_worker, '') <> ''
      ORDER BY c.run_after, c.id
      LIMIT 1
      FOR UPDATE SKIP LOCKED)
  RETURNING j.id, j.kind, j.payload, j.workspace_id, j.lock_token
$$
"""
HEARTBEAT_JOB = """
CREATE FUNCTION core.heartbeat_job(p_id bigint, p_worker text, p_lock_token uuid) RETURNS boolean
  LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
  WITH beat AS (
    UPDATE core.job SET locked_at = now()
     WHERE id = p_id AND locked_by = p_worker AND lock_token = p_lock_token
       AND done_at IS NULL AND failed_at IS NULL
    RETURNING 1)
  SELECT EXISTS (SELECT 1 FROM beat)
$$
"""
FINISH_JOB = """
CREATE FUNCTION core.finish_job(p_id bigint, p_worker text, p_lock_token uuid, p_ok boolean, p_error text)
  RETURNS boolean
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_job core.job%ROWTYPE;
  v_wait double precision;
  v_ok boolean := coalesce(p_ok, false);
BEGIN
  SELECT * INTO v_job FROM core.job j
   WHERE j.id = p_id AND j.locked_by = p_worker AND j.lock_token = p_lock_token
     AND j.done_at IS NULL AND j.failed_at IS NULL
   FOR UPDATE;
  IF NOT FOUND THEN
    RETURN false;
  END IF;
  v_wait := CASE v_job.attempts WHEN 1 THEN 60 WHEN 2 THEN 300 ELSE 1800 END * (0.9 + random() * 0.2);
  UPDATE core.job
     SET done_at = CASE WHEN v_ok THEN now() END,
         failed_at = CASE WHEN NOT v_ok AND v_job.attempts >= v_job.max_attempts THEN now() END,
         run_after = CASE WHEN v_ok OR v_job.attempts >= v_job.max_attempts THEN run_after
                          ELSE now() + make_interval(secs => v_wait) END,
         last_error = CASE WHEN v_ok THEN NULL ELSE left(coalesce(p_error, 'failed'), 2000) END,
         locked_by = NULL, locked_at = NULL, lock_token = NULL
   WHERE id = p_id;
  RETURN true;
END $$
"""
FUNCTIONS = {
    "core.claim_job(text[], text)": CLAIM_JOB,
    "core.heartbeat_job(bigint, text, uuid)": HEARTBEAT_JOB,
    "core.finish_job(bigint, text, uuid, boolean, text)": FINISH_JOB,
}


def upgrade() -> None:
    for signature, body in FUNCTIONS.items():
        op.execute(body)
        for statement in hand_to_definer(signature, WORKERS):
            op.execute(statement)


def downgrade() -> None:
    for signature in reversed(list(FUNCTIONS)):
        op.execute(f"DROP FUNCTION {signature}")


# MVP-2: claim with SKIP LOCKED and a fresh lock token, heartbeat, and finish with backoff or dead-letter.
