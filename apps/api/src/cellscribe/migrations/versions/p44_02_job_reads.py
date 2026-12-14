from alembic import op

from cellscribe.core.db.definer import hand_to_definer

revision = "p44_02"
down_revision = "p44_01"
branch_labels = None
depends_on = None

OPEN_JOBS = """
CREATE FUNCTION core.open_jobs()
  RETURNS TABLE (id bigint, kind text, step text, state text, state_rank integer, attempts smallint,
                 max_attempts smallint, run_after timestamptz, queued_at timestamptz,
                 started_at timestamptz, failed_at timestamptz, failure_code text, failure_trace text)
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
  SELECT s.id, s.kind, s.step, s.state,
         CASE s.state WHEN 'failed' THEN 0 WHEN 'running' THEN 1 ELSE 2 END,
         s.attempts, s.max_attempts, s.run_after, s.created_at,
         CASE WHEN s.state = 'running' THEN s.locked_at END, s.failed_at,
         CASE WHEN s.state <> 'failed' THEN NULL
              WHEN s.last_error ~ '^timed_out' OR s.last_error = 'lock expired' THEN 'timed_out'
              ELSE 'attempts_exhausted' END,
         CASE WHEN s.state = 'failed' THEN substring(s.last_error FROM 'trace=([0-9a-f]{32})') END
    FROM (SELECT j.*,
                 CASE WHEN j.failed_at IS NOT NULL THEN 'failed'
                      WHEN j.locked_at >= now() - interval '90 seconds' THEN 'running'
                      ELSE 'waiting' END AS state
            FROM core.job j
           WHERE j.workspace_id = core.current_workspace() AND j.done_at IS NULL) s
$$
"""
JOB_PAGE = """
CREATE FUNCTION core.job_page(p_state text, p_after_rank integer, p_after_id bigint, p_limit integer)
  RETURNS TABLE (id bigint, kind text, step text, state text, state_rank integer, attempts smallint,
                 max_attempts smallint, run_after timestamptz, queued_at timestamptz,
                 started_at timestamptz, failed_at timestamptz, failure_code text, failure_trace text)
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
  SELECT o.* FROM core.open_jobs() o
   WHERE (p_state IS NULL OR o.state = p_state)
     AND (p_after_rank IS NULL OR (o.state_rank, o.id) > (p_after_rank, coalesce(p_after_id, 0)))
   ORDER BY o.state_rank, o.id
   LIMIT least(greatest(coalesce(p_limit, 50), 1), 201)
$$
"""
JOB_COUNTS = """
CREATE FUNCTION core.job_counts()
  RETURNS TABLE (running bigint, waiting bigint, failed bigint, oldest_waiting_at timestamptz)
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
  SELECT count(*) FILTER (WHERE o.state = 'running'), count(*) FILTER (WHERE o.state = 'waiting'),
         count(*) FILTER (WHERE o.state = 'failed'), min(o.queued_at) FILTER (WHERE o.state = 'waiting')
    FROM core.open_jobs() o
$$
"""
FUNCTIONS = {
    "core.open_jobs()": (OPEN_JOBS, []),
    "core.job_page(text, integer, bigint, integer)": (JOB_PAGE, ["cs_app"]),
    "core.job_counts()": (JOB_COUNTS, ["cs_app"]),
}


def upgrade() -> None:
    for signature, (body, roles) in FUNCTIONS.items():
        op.execute(body)
        for statement in hand_to_definer(signature, roles):
            op.execute(statement)


def downgrade() -> None:
    for signature in reversed(list(FUNCTIONS)):
        op.execute(f"DROP FUNCTION {signature}")


# Batch 4.4: F4's page and counts of the current workspace's open jobs, status and failure code only.
