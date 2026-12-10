from alembic import op

from cellscribe.core.db.history import as_replacement, earlier_function, earlier_module, edited_function

revision = "p3_15"
down_revision = "p3_14"
branch_labels = None
depends_on = None

TEMPLATE = """
CREATE OR REPLACE FUNCTION audit.{name}({arguments}p_after_seq bigint DEFAULT 0,
    p_after_hash bytea DEFAULT decode('00', 'hex'))
  RETURNS TABLE (checked bigint, last_seq bigint, broken_at bigint, reason text)
  LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_head audit.chain_head%ROWTYPE;
BEGIN
  IF NOT ({guard}) THEN
    RAISE EXCEPTION '{refusal}' USING ERRCODE = '{code}';
  END IF;
  SELECT * INTO v_head FROM audit.chain_head h WHERE h.kind = '{table}' AND h.scope = {head_scope};
  RETURN QUERY
  WITH chain AS (
    SELECT e.seq, e.prev_hash, e.hash,
           audit.link_hash(e.prev_hash, '{table}', {scope}, e.seq, e.at, e.actor, e.action, e.target,
                           e.detail, {ref}) AS recomputed,
           lag(e.seq, 1, p_after_seq) OVER w AS seq_before,
           lag(e.hash, 1, p_after_hash) OVER w AS hash_before
      FROM audit.{table} e
     WHERE {scope_filter} AND e.seq > p_after_seq
    WINDOW w AS (ORDER BY e.seq)),
  judged AS (
    SELECT c.seq, c.seq_before,
           CASE WHEN c.seq <> c.seq_before + 1 THEN 'missing'
                WHEN c.prev_hash <> c.hash_before THEN 'link'
                WHEN c.recomputed <> c.hash THEN 'hash' END AS fault
      FROM chain c),
  summary AS (
    SELECT count(*)::bigint AS rows_read, max(j.seq) AS last_read,
           (array_agg(CASE WHEN j.fault = 'missing' THEN j.seq_before + 1 ELSE j.seq END ORDER BY j.seq)
              FILTER (WHERE j.fault IS NOT NULL))[1] AS first_break,
           (array_agg(j.fault ORDER BY j.seq) FILTER (WHERE j.fault IS NOT NULL))[1] AS first_fault
      FROM judged j),
  tail AS (SELECT c.seq, c.hash FROM chain c ORDER BY c.seq DESC LIMIT 1),
  head AS (
    SELECT v_head.seq IS NOT NULL
           AND (v_head.seq, v_head.hash) IS DISTINCT FROM
               (coalesce((SELECT t.seq FROM tail t), p_after_seq),
                coalesce((SELECT t.hash FROM tail t), p_after_hash)) AS differs)
  SELECT s.rows_read, s.last_read,
         CASE WHEN s.first_fault IS NULL AND h.differs THEN coalesce(s.last_read, p_after_seq) + 1
              ELSE s.first_break END,
         CASE WHEN s.first_fault IS NULL AND h.differs THEN 'head' ELSE s.first_fault END
    FROM summary s CROSS JOIN head h;
END $$
"""
HEAD_SCOPES = {
    "verify_chain": "core.current_workspace()::text",
    "verify_org_chain": "p_organisation::text",
    "verify_platform_chain": "'platform'",
}
APPEND_PLATFORM_EVENT = """
CREATE OR REPLACE FUNCTION audit.append_platform_event(p_action text, p_target text, p_detail jsonb)
  RETURNS bigint
  LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$ INSERT INTO audit.platform_event (seq, actor, action, target, detail, prev_hash, hash)
      VALUES (0, coalesce(core.current_user_id()::text, 'system'), p_action, p_target,
              coalesce(p_detail, '{}'), '', '')
      RETURNING seq $$
"""
ADVISORY = (
    "PERFORM pg_advisory_xact_lock(hashtextextended('support:' || p_workspace || ':' || p_grantee, 0));"
)
ROW_LOCK = "PERFORM 1 FROM core.workspace w WHERE w.id = p_workspace FOR NO KEY UPDATE;"


def upgrade() -> None:
    chains = earlier_module("p3_05").CHAINS
    for values in chains.values():
        op.execute(TEMPLATE.format(**values, head_scope=HEAD_SCOPES[values["name"]]))
    op.execute(APPEND_PLATFORM_EVENT)
    op.execute(edited_function("p3_07", "GRANT_SUPPORT", ADVISORY, ROW_LOCK))


def downgrade() -> None:
    module = earlier_module("p3_05")
    for values in module.CHAINS.values():
        op.execute(as_replacement(module.TEMPLATE.format(**values)))
    op.execute(earlier_function("p3_04", "APPEND_PLATFORM_EVENT"))
    op.execute(earlier_function("p3_07", "GRANT_SUPPORT"))


# Chain checks hash with the kind and compare the head with the last row; support grants lock a row.
