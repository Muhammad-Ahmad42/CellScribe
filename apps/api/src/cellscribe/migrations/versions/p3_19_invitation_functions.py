from alembic import op

from cellscribe.core.db.definer import hand_to_definer

revision = "p3_19"
down_revision = "p3_18"
branch_labels = None
depends_on = None

FRESH_LINK_CODE = """
CREATE FUNCTION core.new_invitation_token() RETURNS text
  LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$ SELECT replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '') $$
"""

CAN_MANAGE = """
CREATE FUNCTION core.can_manage_invitation(p_organisation uuid, p_workspace uuid) RETURNS boolean
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$ SELECT core.is_org_admin(p_organisation)
          OR (p_workspace IS NOT NULL AND coalesce(p_workspace = core.current_workspace(), false)
              AND core.is_workspace_admin(p_workspace)) $$
"""
AUDIT_INVITATION = """
CREATE FUNCTION core.audit_invitation(
    p_invitation uuid, p_organisation uuid, p_workspace uuid, p_action text, p_detail jsonb)
  RETURNS void
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_seq bigint;
BEGIN
  IF p_workspace IS NOT NULL THEN
    v_seq := audit.append_event(p_workspace, p_action, 'invitation:' || p_invitation, p_detail);
  END IF;
  PERFORM audit.append_org_event(p_organisation, p_action, 'invitation:' || p_invitation,
                                 p_detail || jsonb_build_object('workspace_id', p_workspace),
                                 p_workspace, v_seq);
END $$
"""
CREATE_INVITATION = """
CREATE FUNCTION core.create_invitation(p_organisation uuid, p_workspace uuid, p_role text, p_email text)
  RETURNS TABLE (invitation_id uuid, token text)
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_organisation uuid := p_organisation;
  v_id uuid := uuidv7();
  v_token text := core.new_invitation_token();
  v_expires timestamptz := now() + interval '7 days';
  v_kind text := CASE WHEN p_workspace IS NULL THEN 'organisation_admin' ELSE 'member' END;
BEGIN
  IF p_workspace IS NOT NULL THEN
    SELECT w.organisation_id INTO v_organisation FROM core.workspace w
     WHERE w.id = p_workspace AND (p_organisation IS NULL OR w.organisation_id = p_organisation);
  END IF;
  IF v_organisation IS NULL OR NOT core.can_manage_invitation(v_organisation, p_workspace) THEN
    RAISE EXCEPTION 'not-invitation-admin' USING ERRCODE = 'CS403';
  END IF;
  IF coalesce(btrim(p_email), '') NOT LIKE '%_@_%' OR (p_workspace IS NULL) <> (p_role IS NULL) THEN
    RAISE EXCEPTION 'invitation-incomplete' USING ERRCODE = 'CS400';
  END IF;
  INSERT INTO core.invitation (id, kind, organisation_id, workspace_id, role, email, invited_by, token_hash,
                               expires_at)
  VALUES (v_id, v_kind, v_organisation, p_workspace, p_role, btrim(p_email), core.current_user_id(),
          sha256(convert_to(v_token, 'UTF8')), v_expires);
  PERFORM core.audit_invitation(v_id, v_organisation, p_workspace, 'invitation.created',
            jsonb_build_object('kind', v_kind, 'role', p_role, 'expires_at', v_expires));
  RETURN QUERY SELECT v_id, v_token;
END $$
"""
OPEN_INVITATION = """
CREATE FUNCTION core.open_invitation(p_invitation uuid) RETURNS core.invitation
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_found core.invitation%ROWTYPE;
BEGIN
  SELECT * INTO v_found FROM core.invitation i WHERE i.id = p_invitation FOR UPDATE;
  IF NOT FOUND OR NOT core.can_manage_invitation(v_found.organisation_id, v_found.workspace_id) THEN
    RAISE EXCEPTION 'invitation-invalid' USING ERRCODE = 'CS404';
  END IF;
  RETURN v_found;
END $$
"""
WITHDRAW_INVITATION = """
CREATE FUNCTION core.withdraw_invitation(p_invitation uuid) RETURNS boolean
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_found core.invitation := core.open_invitation(p_invitation);
BEGIN
  IF v_found.accepted_at IS NOT NULL OR v_found.revoked_at IS NOT NULL THEN
    RETURN false;
  END IF;
  UPDATE core.invitation SET revoked_at = now(), token_hash = NULL WHERE id = p_invitation;
  PERFORM core.audit_invitation(p_invitation, v_found.organisation_id, v_found.workspace_id,
                                'invitation.withdrawn', jsonb_build_object('kind', v_found.kind));
  RETURN true;
END $$
"""
REISSUE = """
CREATE FUNCTION core.reissue_invitation_token(p_invitation uuid) RETURNS text
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_found core.invitation := core.open_invitation(p_invitation);
  v_token text := core.new_invitation_token();
  v_expires timestamptz := now() + interval '7 days';
BEGIN
  IF v_found.revoked_at IS NOT NULL THEN
    RAISE EXCEPTION 'invitation-invalid' USING ERRCODE = 'CS404';
  END IF;
  IF v_found.accepted_at IS NOT NULL THEN
    RAISE EXCEPTION 'invitation-used' USING ERRCODE = 'CS409';
  END IF;
  UPDATE core.invitation SET token_hash = sha256(convert_to(v_token, 'UTF8')), expires_at = v_expires
   WHERE id = p_invitation;
  PERFORM core.audit_invitation(p_invitation, v_found.organisation_id, v_found.workspace_id,
                                'invitation.reissued', jsonb_build_object('expires_at', v_expires));
  RETURN v_token;
END $$
"""
FUNCTIONS = {
    "core.new_invitation_token()": (FRESH_LINK_CODE, []),
    "core.can_manage_invitation(uuid, uuid)": (CAN_MANAGE, []),
    "core.audit_invitation(uuid, uuid, uuid, text, jsonb)": (AUDIT_INVITATION, []),
    "core.open_invitation(uuid)": (OPEN_INVITATION, []),
    "core.create_invitation(uuid, uuid, text, text)": (CREATE_INVITATION, ["cs_app"]),
    "core.withdraw_invitation(uuid)": (WITHDRAW_INVITATION, ["cs_app"]),
    "core.reissue_invitation_token(uuid)": (REISSUE, ["cs_app"]),
}
GRANTS = [
    "REVOKE SELECT, INSERT, UPDATE ON core.invitation FROM cs_app",
    "GRANT SELECT (id, kind, organisation_id, workspace_id, role, email, invited_by, created_at, expires_at, "
    "accepted_at, accepted_user_id, revoked_at) ON core.invitation TO cs_app",
]
UNDO_GRANTS = [
    "REVOKE SELECT ON core.invitation FROM cs_app",
    "GRANT SELECT, INSERT, UPDATE ON core.invitation TO cs_app",
]


def upgrade() -> None:
    for statement in GRANTS:
        op.execute(statement)
    for signature, (body, roles) in FUNCTIONS.items():
        op.execute(body)
        for statement in hand_to_definer(signature, roles):
            op.execute(statement)


def downgrade() -> None:
    for signature in reversed(list(FUNCTIONS)):
        op.execute(f"DROP FUNCTION {signature}")
    for statement in UNDO_GRANTS:
        op.execute(statement)


# Invitations are written only by definer functions for admins, audited; cs_app reads them without the hash.
