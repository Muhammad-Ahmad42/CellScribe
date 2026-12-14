from alembic import op

from cellscribe.core.db.definer import hand_to_definer
from cellscribe.core.db.history import earlier_function, edited_function

revision = "p44_06"
down_revision = "p44_05"
branch_labels = None
depends_on = None

OLD_CHECK = "audit.check_link(text, jsonb)"
NEW_CHECK = "audit.check_link(text, jsonb, text)"
ACTOR_SIGNATURE = "audit.session_actor(text)"
SESSION_ACTOR = """
CREATE FUNCTION audit.session_actor(p_kind text) RETURNS text
  LANGUAGE sql STABLE SET search_path = pg_catalog, core, pg_temp
AS $$ SELECT CASE
         WHEN p_kind = 'platform_event' AND pg_has_role(session_user, 'cs_operator', 'MEMBER')
              AND current_setting('cellscribe.operator', true) ~ '^[a-z][a-z0-9._-]{0,62}$'
         THEN 'operator:' || current_setting('cellscribe.operator', true)
         ELSE coalesce(core.current_user_id()::text, 'system') END $$
"""
CHECK_LINK = """
CREATE FUNCTION audit.check_link(p_actor text, p_row jsonb, p_kind text) RETURNS void
  LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
BEGIN
  IF p_actor IS DISTINCT FROM audit.session_actor(p_kind)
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
OLD_CALL = "audit.check_link(NEW.actor, v_row)"
NEW_CALL = "audit.check_link(NEW.actor, v_row, TG_TABLE_NAME)"
OLD_ACTOR = "coalesce(core.current_user_id()::text, 'system')"
NEW_ACTOR = "audit.session_actor('platform_event')"


def upgrade() -> None:
    for signature, body in ((ACTOR_SIGNATURE, SESSION_ACTOR), (NEW_CHECK, CHECK_LINK)):
        op.execute(body)
        for statement in hand_to_definer(signature, []):
            op.execute(statement)
    op.execute(edited_function("p3_14", "CHAIN", OLD_CALL, NEW_CALL))
    op.execute(edited_function("p3_15", "APPEND_PLATFORM_EVENT", OLD_ACTOR, NEW_ACTOR))
    op.execute(f"DROP FUNCTION {OLD_CHECK}")


def downgrade() -> None:
    op.execute(earlier_function("p3_14", "CHECK_LINK"))
    for statement in hand_to_definer(OLD_CHECK, []):
        op.execute(statement)
    op.execute(earlier_function("p3_14", "CHAIN"))
    op.execute(earlier_function("p3_15", "APPEND_PLATFORM_EVENT"))
    op.execute(f"DROP FUNCTION {NEW_CHECK}")
    op.execute(f"DROP FUNCTION {ACTOR_SIGNATURE}")


# Batch 4.4 (B106): an operator:<name> actor, only from a cs_operator session and only on the platform chain.
