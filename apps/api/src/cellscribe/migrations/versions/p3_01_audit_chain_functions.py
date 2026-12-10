from alembic import op

from cellscribe.core.db.definer import hand_to_definer

revision = "p3_01"
down_revision = "mvp12_03"
branch_labels = None
depends_on = None

LINK_HASH = """
CREATE FUNCTION audit.link_hash(
    p_prev bytea, p_scope text, p_seq bigint, p_at timestamptz, p_actor text, p_action text,
    p_target text, p_detail jsonb, p_ref text)
  RETURNS bytea
  LANGUAGE sql STABLE SET search_path = pg_catalog, core, pg_temp
AS $$ SELECT sha256(p_prev || convert_to(jsonb_build_array(
       p_scope, p_seq, to_char(p_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US'),
       p_actor, p_action, p_target, p_detail, p_ref)::text, 'UTF8')) $$
"""
CHAIN = """
CREATE FUNCTION audit.chain() RETURNS trigger
  LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_column text := TG_ARGV[0];
  v_row jsonb;
  v_scope text;
  v_seq bigint;
  v_hash bytea;
BEGIN
  NEW.at := clock_timestamp();
  v_row := to_jsonb(NEW);
  v_scope := CASE WHEN v_column = '' THEN 'platform' ELSE v_row ->> v_column END;
  PERFORM pg_advisory_xact_lock(hashtextextended(TG_TABLE_NAME || ':' || v_scope, 0));
  EXECUTE format('SELECT e.seq, e.hash FROM %I.%I e WHERE %s ORDER BY e.seq DESC LIMIT 1',
                 TG_TABLE_SCHEMA, TG_TABLE_NAME,
                 CASE WHEN v_column = '' THEN 'true' ELSE format('e.%I = $1::uuid', v_column) END)
     INTO v_seq, v_hash USING v_scope;
  NEW.seq := coalesce(v_seq, 0) + 1;
  NEW.prev_hash := coalesce(v_hash, decode('00', 'hex'));
  NEW.hash := audit.link_hash(NEW.prev_hash, v_scope, NEW.seq, NEW.at, NEW.actor, NEW.action, NEW.target,
                              NEW.detail,
                              nullif(concat_ws('#', v_row ->> 'ref_workspace_id', v_row ->> 'ref_seq'), ''));
  RETURN NEW;
END $$
"""
REFUSE_CHANGE = """
CREATE FUNCTION audit.refuse_change() RETURNS trigger
  LANGUAGE plpgsql SET search_path = pg_catalog, core, pg_temp
AS $$
BEGIN
  RAISE EXCEPTION 'audit-append-only' USING ERRCODE = '42501';
END $$
"""
FUNCTIONS = {
    "audit.link_hash(bytea, text, bigint, timestamptz, text, text, text, jsonb, text)": LINK_HASH,
    "audit.chain()": CHAIN,
    "audit.refuse_change()": REFUSE_CHANGE,
}


def upgrade() -> None:
    for signature, body in FUNCTIONS.items():
        op.execute(body)
        for statement in hand_to_definer(signature, []):
            op.execute(statement)


def downgrade() -> None:
    for signature in reversed(list(FUNCTIONS)):
        op.execute(f"DROP FUNCTION {signature}")


# Audit chains: the unambiguous link hash, the shared chain trigger and the append-only refusal.
