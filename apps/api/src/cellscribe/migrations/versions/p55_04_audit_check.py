from alembic import op

from cellscribe.core.db.definer import hand_to_definer
from cellscribe.core.db.history import earlier_module, edited_function

revision = "p55_04"
down_revision = "p55_03"
branch_labels = None
depends_on = None

OLD = "audit.verify_and_anchor(text, text, bigint, bytea)"
NEW = "audit.verify_and_anchor(text, text, bigint, bytea, uuid, bigint)"
VERIFY_WORKSPACE = """
CREATE FUNCTION audit.verify_workspace_chain(
    p_requested_by uuid, p_job_id bigint, p_expected_seq bigint, p_expected_hash bytea)
  RETURNS TABLE (checked bigint, last_seq bigint, broken_at bigint, reason text, head_seq bigint)
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
BEGIN
  IF core.current_workspace() IS NULL THEN
    RAISE EXCEPTION 'workspace-required' USING ERRCODE = 'CS400';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM core.membership m WHERE m.workspace_id = core.current_workspace()
                  AND m.user_id = p_requested_by AND m.ended_at IS NULL) THEN
    RAISE EXCEPTION 'requester-not-member' USING ERRCODE = 'CS400';
  END IF;
  RETURN QUERY SELECT * FROM audit.verify_and_anchor('event', core.current_workspace()::text,
                                                     p_expected_seq, p_expected_hash, p_requested_by,
                                                         p_job_id);
END $$
"""
ORG_REF = """
CREATE FUNCTION audit.org_ref(p_seq bigint) RETURNS bigint
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
  SELECT o.seq FROM audit.org_event o
   WHERE o.ref_workspace_id = core.current_workspace() AND o.ref_seq = p_seq
$$
"""
OPEN_JOBS_OF_KIND = """
CREATE FUNCTION core.open_jobs_of_kind(p_kind text)
  RETURNS TABLE (id bigint, state text, queued_at timestamptz, started_at timestamptz,
                 failed_at timestamptz, failure_trace text)
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
  (SELECT o.id, o.state, o.queued_at, o.started_at, o.failed_at, o.failure_trace
     FROM core.open_jobs() o JOIN core.job j ON j.id = o.id
    WHERE j.kind = p_kind AND o.state IN ('waiting', 'running'))
  UNION ALL
  (SELECT j.id, 'failed', j.created_at, j.locked_at, j.failed_at,
          substring(j.last_error FROM 'trace=([0-9a-f]{32})')
     FROM core.job j
    WHERE j.workspace_id = core.current_workspace() AND j.kind = p_kind AND j.failed_at IS NOT NULL
    ORDER BY j.failed_at DESC LIMIT 1)
$$
"""
FUNCTIONS = {
    "audit.verify_workspace_chain(uuid, bigint, bigint, bytea)": (VERIFY_WORKSPACE, ["cs_app"]),
    "audit.org_ref(bigint)": (ORG_REF, ["cs_app"]),
    "core.open_jobs_of_kind(text)": (OPEN_JOBS_OF_KIND, ["cs_app"]),
}


def upgrade() -> None:
    body = edited_function(
        "p44_12",
        "VERIFY_AND_ANCHOR",
        "p_expected_hash bytea)",
        "p_expected_hash bytea,\n    p_requested_by uuid DEFAULT NULL, p_job_id bigint DEFAULT NULL)",
    )
    body = body.replace(
        "'head_seq', v_head.seq);",
        "'head_seq', v_head.seq,\n"
        "                                 'requested_by', p_requested_by, 'job_id', p_job_id);",
    )
    op.execute(f"DROP FUNCTION {OLD}")
    op.execute(body)
    for statement in hand_to_definer(NEW, ["cs_scheduler"]):
        op.execute(statement)
    for signature, (text, roles) in FUNCTIONS.items():
        op.execute(text)
        for statement in hand_to_definer(signature, roles):
            op.execute(statement)
    op.execute("CREATE INDEX event_by_action ON audit.event (workspace_id, action, seq)")


def downgrade() -> None:
    op.execute("DROP INDEX audit.event_by_action")
    for signature in reversed(list(FUNCTIONS)):
        op.execute(f"DROP FUNCTION {signature}")
    op.execute(f"DROP FUNCTION {NEW}")
    op.execute(earlier_module("p44_12").VERIFY_AND_ANCHOR)
    for statement in hand_to_definer(OLD, ["cs_scheduler"]):
        op.execute(statement)


# Batch 5.5: the audit check records who asked and which job; workspace check, org_ref, jobs by kind.
