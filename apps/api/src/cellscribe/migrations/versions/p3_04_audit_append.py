from alembic import op

from cellscribe.core.db.definer import hand_to_definer

revision = "p3_04"
down_revision = "p3_03"
branch_labels = None
depends_on = None

APPEND_EVENT = """
CREATE FUNCTION audit.append_event(p_workspace uuid, p_action text, p_target text, p_detail jsonb)
  RETURNS bigint
  LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$ INSERT INTO audit.event (workspace_id, seq, actor, action, target, detail, prev_hash, hash)
      VALUES (p_workspace, 0, coalesce(core.current_user_id()::text, 'system'), p_action, p_target,
              coalesce(p_detail, '{}'), '', '')
      RETURNING seq $$
"""
APPEND_ORG_EVENT = """
CREATE FUNCTION audit.append_org_event(
    p_organisation uuid, p_action text, p_target text, p_detail jsonb, p_ref_workspace uuid, p_ref_seq bigint)
  RETURNS bigint
  LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$ INSERT INTO audit.org_event (organisation_id, seq, actor, action, target, detail, ref_workspace_id,
                                   ref_seq, prev_hash, hash)
      VALUES (p_organisation, 0, coalesce(core.current_user_id()::text, 'system'), p_action, p_target,
              coalesce(p_detail, '{}'), p_ref_workspace, p_ref_seq, '', '')
      RETURNING seq $$
"""
APPEND_PLATFORM_EVENT = """
CREATE FUNCTION audit.append_platform_event(p_action text, p_target text, p_detail jsonb) RETURNS bigint
  LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$ INSERT INTO audit.platform_event (seq, actor, action, target, detail, prev_hash, hash)
      VALUES (0, 'system', p_action, p_target, coalesce(p_detail, '{}'), '', '')
      RETURNING seq $$
"""
RECORD = """
CREATE FUNCTION audit.record(p_action text, p_target text, p_detail jsonb) RETURNS bigint
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_workspace uuid := core.current_workspace();
  v_grant uuid;
BEGIN
  IF v_workspace IS NULL OR core.current_user_id() IS NULL OR NOT core.support_active(v_workspace) THEN
    RAISE EXCEPTION 'support-grant-required' USING ERRCODE = 'CS403';
  END IF;
  IF coalesce(btrim(p_action), '') = '' OR p_target IS NULL THEN
    RAISE EXCEPTION 'audit-incomplete' USING ERRCODE = 'CS400';
  END IF;
  SELECT g.id INTO v_grant FROM core.support_grant g
   WHERE g.workspace_id = v_workspace AND g.grantee_id = core.current_user_id()
     AND g.revoked_at IS NULL AND g.starts_at <= now() AND now() < g.ends_at
   ORDER BY g.ends_at DESC LIMIT 1;
  UPDATE core.support_grant SET last_used_at = now()
   WHERE id = v_grant AND (last_used_at IS NULL OR last_used_at < now() - interval '1 minute');
  RETURN audit.append_event(v_workspace, p_action, p_target,
                            coalesce(p_detail, '{}') || jsonb_build_object('support_grant_id', v_grant));
END $$
"""
FUNCTIONS = {
    "audit.append_event(uuid, text, text, jsonb)": (APPEND_EVENT, []),
    "audit.append_org_event(uuid, text, text, jsonb, uuid, bigint)": (APPEND_ORG_EVENT, []),
    "audit.append_platform_event(text, text, jsonb)": (APPEND_PLATFORM_EVENT, []),
    "audit.record(text, text, jsonb)": (RECORD, ["cs_support"]),
}


def upgrade() -> None:
    for signature, (body, roles) in FUNCTIONS.items():
        op.execute(body)
        for statement in hand_to_definer(signature, roles):
            op.execute(statement)


def downgrade() -> None:
    for signature in reversed(list(FUNCTIONS)):
        op.execute(f"DROP FUNCTION {signature}")


# Internal appenders for the three chains, and audit.record for support, which holds no INSERT right.
