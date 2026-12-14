from alembic import op

from cellscribe.core.db.definer import hand_to_definer
from cellscribe.core.db.history import earlier_module

revision = "p44_12"
down_revision = "p44_11"
branch_labels = None
depends_on = None

OLD_SIGNATURE = "audit.verify_and_anchor(text, text)"
NEW_SIGNATURE = "audit.verify_and_anchor(text, text, bigint, bytea)"
VERIFY_AND_ANCHOR = """
CREATE FUNCTION audit.verify_and_anchor(
    p_kind text, p_scope text, p_expected_seq bigint, p_expected_hash bytea)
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
  IF (p_expected_seq IS NULL) <> (p_expected_hash IS NULL) OR p_expected_seq < 0 THEN
    RAISE EXCEPTION 'expected-position-invalid' USING ERRCODE = 'CS400';
  END IF;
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
  IF v_reason IS NULL AND p_expected_seq IS NOT NULL AND coalesce(v_head.seq, 0) < p_expected_seq THEN
    v_reason := 'behind';
    v_broken := coalesce(v_head.seq, 0) + 1;
  ELSIF v_reason IS NULL AND p_expected_seq > 0
        AND audit.row_hash(p_kind, v_id, p_expected_seq) IS DISTINCT FROM p_expected_hash THEN
    v_reason := 'rewritten';
    v_broken := p_expected_seq;
  ELSIF v_reason IS NULL AND v_known AND coalesce(v_head.seq, 0) < v_pos.seq THEN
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


def upgrade() -> None:
    op.execute(VERIFY_AND_ANCHOR)
    for statement in hand_to_definer(NEW_SIGNATURE, ["cs_scheduler"]):
        op.execute(statement)
    op.execute(f"DROP FUNCTION {OLD_SIGNATURE}")


def downgrade() -> None:
    op.execute(earlier_module("p44_08").VERIFY_AND_ANCHOR)
    for statement in hand_to_definer(OLD_SIGNATURE, ["cs_scheduler"]):
        op.execute(statement)
    op.execute(f"DROP FUNCTION {NEW_SIGNATURE}")


# M1 (B104): the nightly check also holds each chain to the seq and hash the last external digest recorded.
