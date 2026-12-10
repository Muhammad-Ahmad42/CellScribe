from alembic import op

from cellscribe.core.db.audit import refuse_if_rows
from cellscribe.core.db.definer import hand_to_definer
from cellscribe.core.db.history import earlier_function
from cellscribe.core.db.rls import force_row_security

revision = "p3_14"
down_revision = "p3_13"
branch_labels = None
depends_on = None

CHAINS = ["audit.event", "audit.org_event", "audit.platform_event"]
OLD_LINK_HASH = "audit.link_hash(bytea, text, bigint, timestamptz, text, text, text, jsonb, text)"
LINK_HASH_SIGNATURE = "audit.link_hash(bytea, text, text, bigint, timestamptz, text, text, text, jsonb, text)"
CHECK_SIGNATURE = "audit.check_link(text, jsonb)"

CHAIN_HEAD = """
CREATE TABLE audit.chain_head (
  kind  text NOT NULL CONSTRAINT chain_head_kind CHECK (kind IN ('event', 'org_event', 'platform_event')),
  scope text NOT NULL,
  seq   bigint NOT NULL DEFAULT 0,
  hash  bytea NOT NULL DEFAULT decode('00', 'hex'),
  at    timestamptz NOT NULL DEFAULT '-infinity',
  PRIMARY KEY (kind, scope)
)
"""
LINK_HASH = """
CREATE FUNCTION audit.link_hash(
    p_prev bytea, p_kind text, p_scope text, p_seq bigint, p_at timestamptz, p_actor text, p_action text,
    p_target text, p_detail jsonb, p_ref text)
  RETURNS bytea
  LANGUAGE sql STABLE SET search_path = pg_catalog, core, pg_temp
AS $$ SELECT sha256(p_prev || convert_to(jsonb_build_array(
       1, p_kind, p_scope, p_seq, to_char(p_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US'),
       p_actor, p_action, p_target, p_detail, p_ref)::text, 'UTF8')) $$
"""
CHECK_LINK = """
CREATE FUNCTION audit.check_link(p_actor text, p_row jsonb) RETURNS void
  LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
BEGIN
  IF p_actor IS DISTINCT FROM coalesce(core.current_user_id()::text, 'system')
     AND p_actor !~ '^agent:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
    RAISE EXCEPTION 'audit-actor-not-session' USING ERRCODE = '42501';
  END IF;
  IF p_row ->> 'ref_seq' IS NOT NULL AND NOT EXISTS (
       SELECT 1 FROM audit.event e
        WHERE e.workspace_id = (p_row ->> 'ref_workspace_id')::uuid AND e.seq = (p_row ->> 'ref_seq')::bigint)
  THEN
    RAISE EXCEPTION 'audit-reference-missing' USING ERRCODE = '23503';
  END IF;
END $$
"""
CHAIN = """
CREATE OR REPLACE FUNCTION audit.chain() RETURNS trigger
  LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_row jsonb := to_jsonb(NEW);
  v_scope text := CASE WHEN TG_ARGV[0] = '' THEN 'platform' ELSE to_jsonb(NEW) ->> TG_ARGV[0] END;
  v_head audit.chain_head%ROWTYPE;
BEGIN
  PERFORM audit.check_link(NEW.actor, v_row);
  INSERT INTO audit.chain_head (kind, scope) VALUES (TG_TABLE_NAME, v_scope) ON CONFLICT DO NOTHING;
  SELECT * INTO STRICT v_head FROM audit.chain_head h
   WHERE h.kind = TG_TABLE_NAME AND h.scope = v_scope FOR UPDATE;
  NEW.at := greatest(clock_timestamp(), v_head.at);
  NEW.seq := v_head.seq + 1;
  NEW.prev_hash := v_head.hash;
  NEW.hash := audit.link_hash(NEW.prev_hash, TG_TABLE_NAME, v_scope, NEW.seq, NEW.at, NEW.actor, NEW.action,
                              NEW.target, NEW.detail,
                              nullif(concat_ws('#', v_row ->> 'ref_workspace_id', v_row ->> 'ref_seq'), ''));
  UPDATE audit.chain_head SET seq = NEW.seq, hash = NEW.hash, at = NEW.at
   WHERE kind = TG_TABLE_NAME AND scope = v_scope;
  RETURN NEW;
END $$
"""
HEAD_STATEMENTS = [
    CHAIN_HEAD,
    *force_row_security("audit.chain_head"),
    "REVOKE DELETE, TRUNCATE ON audit.chain_head FROM cs_owner",
    "GRANT SELECT, INSERT, UPDATE ON audit.chain_head TO cs_definer",
]


def upgrade() -> None:
    for statement in [*refuse_if_rows(CHAINS), *HEAD_STATEMENTS]:
        op.execute(statement)
    for signature, body in ((LINK_HASH_SIGNATURE, LINK_HASH), (CHECK_SIGNATURE, CHECK_LINK)):
        op.execute(body)
        for statement in hand_to_definer(signature, []):
            op.execute(statement)
    op.execute(CHAIN)
    op.execute(f"DROP FUNCTION {OLD_LINK_HASH}")


def downgrade() -> None:
    for statement in refuse_if_rows(CHAINS):
        op.execute(statement)
    op.execute(earlier_function("p3_01", "LINK_HASH"))
    for statement in hand_to_definer(OLD_LINK_HASH, []):
        op.execute(statement)
    op.execute(earlier_function("p3_01", "CHAIN"))
    op.execute(f"DROP FUNCTION {CHECK_SIGNATURE}")
    op.execute(f"DROP FUNCTION {LINK_HASH_SIGNATURE}")
    op.execute("DROP TABLE audit.chain_head")


# Chain heads locked in place of advisory locks; version and kind in the hash; the actor is the session's.
