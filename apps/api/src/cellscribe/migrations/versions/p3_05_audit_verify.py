from alembic import op

from cellscribe.core.db.definer import hand_to_definer

revision = "p3_05"
down_revision = "p3_04"
branch_labels = None
depends_on = None

TEMPLATE = """
CREATE FUNCTION audit.{name}({arguments}p_after_seq bigint DEFAULT 0,
    p_after_hash bytea DEFAULT decode('00', 'hex'))
  RETURNS TABLE (checked bigint, last_seq bigint, broken_at bigint, reason text)
  LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
BEGIN
  IF NOT ({guard}) THEN
    RAISE EXCEPTION '{refusal}' USING ERRCODE = '{code}';
  END IF;
  RETURN QUERY
  WITH chain AS (
    SELECT e.seq, e.prev_hash, e.hash,
           audit.link_hash(e.prev_hash, {scope}, e.seq, e.at, e.actor, e.action, e.target, e.detail,
                           {ref}) AS recomputed,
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
      FROM chain c)
  SELECT count(*)::bigint, max(j.seq),
         (array_agg(CASE WHEN j.fault = 'missing' THEN j.seq_before + 1 ELSE j.seq END ORDER BY j.seq)
            FILTER (WHERE j.fault IS NOT NULL))[1],
         (array_agg(j.fault ORDER BY j.seq) FILTER (WHERE j.fault IS NOT NULL))[1]
    FROM judged j;
END $$
"""
CHAINS = {
    "audit.verify_chain(bigint, bytea)": {
        "name": "verify_chain",
        "arguments": "",
        "guard": "core.current_workspace() IS NOT NULL",
        "refusal": "workspace-required",
        "code": "CS400",
        "scope": "e.workspace_id::text",
        "ref": "NULL::text",
        "table": "event",
        "scope_filter": "e.workspace_id = core.current_workspace()",
    },
    "audit.verify_org_chain(uuid, bigint, bytea)": {
        "name": "verify_org_chain",
        "arguments": "p_organisation uuid, ",
        "guard": "core.is_org_admin(p_organisation)",
        "refusal": "not-organisation-admin",
        "code": "CS403",
        "scope": "e.organisation_id::text",
        "ref": "nullif(concat_ws('#', e.ref_workspace_id::text, e.ref_seq::text), '')",
        "table": "org_event",
        "scope_filter": "e.organisation_id = p_organisation",
    },
    "audit.verify_platform_chain(bigint, bytea)": {
        "name": "verify_platform_chain",
        "arguments": "",
        "guard": "true",
        "refusal": "unreachable",
        "code": "CS400",
        "scope": "'platform'",
        "ref": "NULL::text",
        "table": "platform_event",
        "scope_filter": "true",
    },
}
ROLES = {
    "audit.verify_chain(bigint, bytea)": ["cs_app"],
    "audit.verify_org_chain(uuid, bigint, bytea)": ["cs_app"],
    "audit.verify_platform_chain(bigint, bytea)": ["cs_scheduler"],
}


def upgrade() -> None:
    op.execute("GRANT USAGE ON SCHEMA audit TO cs_scheduler")
    for signature, values in CHAINS.items():
        op.execute(TEMPLATE.format(**values))
        for statement in hand_to_definer(signature, ROLES[signature]):
            op.execute(statement)


def downgrade() -> None:
    for signature in reversed(list(CHAINS)):
        op.execute(f"DROP FUNCTION {signature}")
    op.execute("REVOKE USAGE ON SCHEMA audit FROM cs_scheduler")


# Chain checks: each walks one chain from an anchor and reports what it read and the first break.
