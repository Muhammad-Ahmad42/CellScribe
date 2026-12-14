from alembic import op

from cellscribe.core.db.definer import hand_to_definer

revision = "p44_08"
down_revision = "p44_07"
branch_labels = None
depends_on = None

SIGNATURES = {
    "audit.chain_scope(text, text)": [],
    "audit.row_hash(text, uuid, bigint)": [],
    "audit.verify_and_anchor(text, text)": ["cs_scheduler"],
}
CHAIN_SCOPE = """
CREATE FUNCTION audit.chain_scope(p_kind text, p_scope text) RETURNS uuid
  LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_uuid text := '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';
BEGIN
  IF p_kind = 'platform_event' AND p_scope = 'platform' THEN
    RETURN NULL;
  END IF;
  IF p_kind = 'event' AND p_scope ~ v_uuid
     AND EXISTS (SELECT 1 FROM core.workspace w WHERE w.id = p_scope::uuid) THEN
    RETURN p_scope::uuid;
  END IF;
  IF p_kind = 'org_event' AND p_scope ~ v_uuid
     AND EXISTS (SELECT 1 FROM core.organisation o WHERE o.id = p_scope::uuid) THEN
    RETURN p_scope::uuid;
  END IF;
  RAISE EXCEPTION 'chain-unknown' USING ERRCODE = 'CS404';
END $$
"""
ROW_HASH = """
CREATE FUNCTION audit.row_hash(p_kind text, p_scope uuid, p_seq bigint) RETURNS bytea
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$ SELECT CASE p_kind
         WHEN 'event' THEN (SELECT e.hash FROM audit.event e WHERE e.workspace_id = p_scope AND e.seq = p_seq)
         WHEN 'org_event' THEN (SELECT e.hash FROM audit.org_event e
                                 WHERE e.organisation_id = p_scope AND e.seq = p_seq)
         ELSE (SELECT e.hash FROM audit.platform_event e WHERE e.seq = p_seq) END $$
"""
VERIFY_AND_ANCHOR = """
CREATE FUNCTION audit.verify_and_anchor(p_kind text, p_scope text)
  RETURNS TABLE (checked bigint, last_seq bigint, broken_at bigint, reason text, head_seq bigint)
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_id uuid := audit.chain_scope(p_kind, p_scope);
  v_pos audit.verified_position%ROWTYPE;
  v_known boolean;
  v_head audit.chain_head%ROWTYPE;
  v_walk record;
  v_reason text;
  v_broken bigint;
  v_detail jsonb;
  v_action text;
BEGIN
  SELECT * INTO v_pos FROM audit.verified_position p WHERE p.kind = p_kind AND p.scope = p_scope FOR UPDATE;
  v_known := FOUND;
  SELECT * INTO v_head FROM audit.chain_head h WHERE h.kind = p_kind AND h.scope = p_scope;
  IF p_kind = 'event' THEN
    SELECT * INTO v_walk FROM audit.walk_event_chain(v_id);
  ELSIF p_kind = 'org_event' THEN
    SELECT * INTO v_walk FROM audit.walk_org_chain(v_id);
  ELSE
    SELECT * INTO v_walk FROM audit.verify_platform_chain();
  END IF;
  v_reason := v_walk.reason;
  v_broken := v_walk.broken_at;
  IF v_reason IS NULL AND v_known AND coalesce(v_head.seq, 0) < v_pos.seq THEN
    v_reason := 'behind';
    v_broken := coalesce(v_head.seq, 0) + 1;
  ELSIF v_reason IS NULL AND v_known AND v_pos.seq > 0
        AND audit.row_hash(p_kind, v_id, v_pos.seq) IS DISTINCT FROM v_pos.hash THEN
    v_reason := 'rewritten';
    v_broken := v_pos.seq;
  END IF;
  IF v_reason IS NULL THEN
    INSERT INTO audit.verified_position AS p (kind, scope, seq, hash, verified_at)
    VALUES (p_kind, p_scope, coalesce(v_head.seq, 0), coalesce(v_head.hash, decode('00', 'hex')), now())
    ON CONFLICT (kind, scope) DO UPDATE
      SET seq = EXCLUDED.seq, hash = EXCLUDED.hash, verified_at = EXCLUDED.verified_at;
  END IF;
  v_action := CASE WHEN v_reason IS NULL THEN 'audit.verified' ELSE 'audit.verify_failed' END;
  v_detail := jsonb_build_object('checked', v_walk.checked, 'last_seq', v_walk.last_seq,
                                 'broken_at', v_broken, 'reason', v_reason, 'head_seq', v_head.seq);
  IF p_kind = 'event' THEN
    PERFORM audit.append_event(v_id, v_action, 'chain:event', v_detail);
  ELSIF p_kind = 'org_event' THEN
    PERFORM audit.append_org_event(v_id, v_action, 'chain:org_event', v_detail, NULL, NULL);
  ELSE
    PERFORM audit.append_platform_event(v_action, 'chain:platform_event', v_detail);
  END IF;
  RETURN QUERY SELECT v_walk.checked, v_walk.last_seq, v_broken, v_reason, v_head.seq;
END $$
"""
BODIES = {
    "audit.chain_scope(text, text)": CHAIN_SCOPE,
    "audit.row_hash(text, uuid, bigint)": ROW_HASH,
    "audit.verify_and_anchor(text, text)": VERIFY_AND_ANCHOR,
}


def upgrade() -> None:
    for signature, roles in SIGNATURES.items():
        op.execute(BODIES[signature])
        for statement in hand_to_definer(signature, roles):
            op.execute(statement)


def downgrade() -> None:
    for signature in reversed(list(SIGNATURES)):
        op.execute(f"DROP FUNCTION {signature}")


# Batch 4.4 (B104): the nightly check of one chain against its last verified position, its result audited.
