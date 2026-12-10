from alembic import op

from cellscribe.core.db.definer import hand_to_definer

revision = "p3_07"
down_revision = "p3_06"
branch_labels = None
depends_on = None

IS_WORKSPACE_ADMIN = """
CREATE FUNCTION core.is_workspace_admin(p_workspace uuid) RETURNS boolean
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$ SELECT EXISTS (SELECT 1 FROM core.membership m
       WHERE m.workspace_id = p_workspace AND m.user_id = core.current_user_id()
         AND m.role = 'workspace_admin' AND m.ended_at IS NULL) $$
"""
GRANT_SUPPORT = """
CREATE FUNCTION core.grant_support(p_workspace uuid, p_grantee uuid, p_ends_at timestamptz, p_reason text)
  RETURNS uuid
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_grant core.support_grant%ROWTYPE;
  v_action text;
  v_before timestamptz;
  v_found boolean;
  v_seq bigint;
BEGIN
  IF p_workspace IS DISTINCT FROM core.current_workspace() OR NOT core.is_workspace_admin(p_workspace) THEN
    RAISE EXCEPTION 'not-workspace-admin' USING ERRCODE = 'CS403';
  END IF;
  IF p_ends_at IS NOT NULL AND (p_ends_at <= now() OR p_ends_at > now() + interval '7 days') THEN
    RAISE EXCEPTION 'support-grant-window' USING ERRCODE = 'CS400';
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('support:' || p_workspace || ':' || p_grantee, 0));
  SELECT * INTO v_grant FROM core.support_grant g
   WHERE g.workspace_id = p_workspace AND g.grantee_id = p_grantee
     AND g.revoked_at IS NULL AND now() < g.ends_at
   FOR UPDATE;
  v_found := FOUND;
  v_before := v_grant.ends_at;
  IF v_found AND p_ends_at IS NULL THEN
    v_action := 'support.ended';
    UPDATE core.support_grant SET revoked_at = now(), revoked_by = core.current_user_id()
     WHERE id = v_grant.id RETURNING * INTO v_grant;
  ELSIF v_found AND p_reason IS NULL THEN
    IF p_ends_at <= v_grant.ends_at THEN
      RAISE EXCEPTION 'support-grant-shorter' USING ERRCODE = 'CS400';
    END IF;
    v_action := 'support.extended';
    UPDATE core.support_grant SET ends_at = p_ends_at WHERE id = v_grant.id RETURNING * INTO v_grant;
  ELSIF v_found THEN
    RAISE EXCEPTION 'support-grant-exists' USING ERRCODE = 'CS409';
  ELSIF p_ends_at IS NULL OR p_reason IS NULL THEN
    RAISE EXCEPTION 'support-grant-ended' USING ERRCODE = 'CS409';
  ELSIF length(btrim(p_reason)) NOT BETWEEN 1 AND 500
        OR NOT EXISTS (SELECT 1 FROM core.app_user u WHERE u.id = p_grantee AND u.is_support) THEN
    RAISE EXCEPTION 'support-grant-invalid' USING ERRCODE = 'CS400';
  ELSE
    v_action := 'support.granted';
    INSERT INTO core.support_grant (id, workspace_id, grantee_id, granted_by, reason, starts_at, ends_at)
    VALUES (uuidv7(), p_workspace, p_grantee, core.current_user_id(), btrim(p_reason), now(), p_ends_at)
    RETURNING * INTO v_grant;
  END IF;
  v_seq := audit.append_event(p_workspace, v_action, 'support_grant:' || v_grant.id,
             jsonb_build_object('grantee_id', p_grantee, 'reason', v_grant.reason,
                                'starts_at', v_grant.starts_at, 'ends_at', v_grant.ends_at,
                                'previous_ends_at', v_before, 'revoked_at', v_grant.revoked_at));
  PERFORM audit.append_org_event((SELECT w.organisation_id FROM core.workspace w WHERE w.id = p_workspace),
            v_action, 'support_grant:' || v_grant.id, jsonb_build_object('workspace_id', p_workspace),
            p_workspace, v_seq);
  RETURN v_grant.id;
END $$
"""
SUPPORT_DIRECTORY = """
CREATE FUNCTION core.support_directory() RETURNS TABLE (user_id uuid, display_name text)
  LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
BEGIN
  IF NOT core.is_workspace_admin(core.current_workspace()) THEN
    RAISE EXCEPTION 'not-workspace-admin' USING ERRCODE = 'CS403';
  END IF;
  RETURN QUERY SELECT u.id, u.display_name FROM core.app_user u WHERE u.is_support ORDER BY u.display_name;
END $$
"""
AUDIT_ACTOR_NAMES = """
CREATE FUNCTION core.audit_actor_names(p_user_ids uuid[])
  RETURNS TABLE (user_id uuid, display_name text, is_support boolean)
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$ SELECT u.id, u.display_name, u.is_support FROM core.app_user u
       WHERE u.id = ANY (p_user_ids) AND core.is_member(core.current_workspace())
         AND EXISTS (SELECT 1 FROM audit.event e
                      WHERE e.workspace_id = core.current_workspace() AND e.actor = u.id::text) $$
"""
FUNCTIONS = {
    "core.is_workspace_admin(uuid)": (IS_WORKSPACE_ADMIN, []),
    "core.grant_support(uuid, uuid, timestamptz, text)": (GRANT_SUPPORT, ["cs_app"]),
    "core.support_directory()": (SUPPORT_DIRECTORY, ["cs_app"]),
    "core.audit_actor_names(uuid[])": (AUDIT_ACTOR_NAMES, ["cs_app"]),
}


def upgrade() -> None:
    for signature, (body, roles) in FUNCTIONS.items():
        op.execute(body)
        for statement in hand_to_definer(signature, roles):
            op.execute(statement)


def downgrade() -> None:
    for signature in reversed(list(FUNCTIONS)):
        op.execute(f"DROP FUNCTION {signature}")


# Support access: a workspace admin grants, extends or ends it on both chains; the staff and actor names.
