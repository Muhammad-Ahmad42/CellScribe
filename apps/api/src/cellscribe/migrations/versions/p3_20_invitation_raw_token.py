from alembic import op

from cellscribe.core.db.definer import hand_to_definer
from cellscribe.core.db.history import earlier_function

revision = "p3_20"
down_revision = "p3_19"
branch_labels = None
depends_on = None

ACCEPT_INVITATION = """
CREATE FUNCTION core.accept_invitation(p_token text) RETURNS uuid
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_user uuid := core.current_user_id();
  v_invitation core.invitation%ROWTYPE;
  v_email text;
  v_verified boolean;
  v_seq bigint;
BEGIN
  SELECT * INTO v_invitation FROM core.invitation i
   WHERE i.token_hash = sha256(convert_to(p_token, 'UTF8')) AND coalesce(p_token, '') <> '' FOR UPDATE;
  IF v_user IS NULL OR NOT FOUND OR v_invitation.revoked_at IS NOT NULL THEN
    RAISE EXCEPTION 'invitation-invalid' USING ERRCODE = 'CS404';
  END IF;
  IF v_invitation.accepted_at IS NOT NULL THEN
    RAISE EXCEPTION 'invitation-used' USING ERRCODE = 'CS409';
  END IF;
  IF v_invitation.expires_at <= now() THEN
    RAISE EXCEPTION 'invitation-expired' USING ERRCODE = 'CS410';
  END IF;
  SELECT u.email, u.email_verified INTO v_email, v_verified FROM core.app_user u WHERE u.id = v_user;
  IF NOT coalesce(v_verified, false) OR lower(v_email) IS DISTINCT FROM lower(v_invitation.email) THEN
    RAISE EXCEPTION 'invitation-invalid' USING ERRCODE = 'CS404';
  END IF;
  IF core.is_deactivated(v_invitation.organisation_id, v_user) THEN
    RAISE EXCEPTION 'person-deactivated' USING ERRCODE = 'CS403';
  END IF;
  IF v_invitation.kind = 'member' THEN
    INSERT INTO core.membership AS m (workspace_id, user_id, role)
    VALUES (v_invitation.workspace_id, v_user, v_invitation.role)
    ON CONFLICT (workspace_id, user_id) DO UPDATE
      SET role = EXCLUDED.role, ended_at = NULL, version = m.version + 1
      WHERE m.ended_at IS NOT NULL;
    v_seq := audit.append_event(v_invitation.workspace_id, 'invitation.accepted',
                                'invitation:' || v_invitation.id,
                                jsonb_build_object('user_id', v_user, 'role', v_invitation.role));
  ELSE
    INSERT INTO core.org_admin (organisation_id, user_id)
    VALUES (v_invitation.organisation_id, v_user)
    ON CONFLICT DO NOTHING;
  END IF;
  UPDATE core.invitation SET accepted_at = now(), accepted_user_id = v_user
   WHERE id = v_invitation.id;
  PERFORM audit.append_org_event(v_invitation.organisation_id, 'invitation.accepted',
                                 'invitation:' || v_invitation.id,
                                 jsonb_build_object('user_id', v_user, 'kind', v_invitation.kind),
                                 v_invitation.workspace_id, v_seq);
  RETURN coalesce(v_invitation.workspace_id, v_invitation.organisation_id);
END $$
"""
INVITATION_PREVIEW = """
CREATE FUNCTION core.invitation_preview(p_token text)
  RETURNS TABLE (state text, organisation_name text, workspace_name text, role text, email text,
                 inviter_name text)
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
  WITH found AS (
    SELECT i.accepted_at, i.expires_at, i.role AS invited_role, i.email AS invited_email,
           o.name AS organisation, w.name AS workspace, u.display_name AS inviter
      FROM core.invitation i
      JOIN core.organisation o ON o.id = i.organisation_id
      LEFT JOIN core.workspace w ON w.id = i.workspace_id
      LEFT JOIN core.app_user u ON u.id = i.invited_by
     WHERE coalesce(p_token, '') <> '' AND i.token_hash = sha256(convert_to(p_token, 'UTF8'))
       AND i.revoked_at IS NULL)
  SELECT CASE WHEN f.accepted_at IS NOT NULL THEN 'used'
              WHEN f.expires_at <= now() THEN 'expired'
              ELSE 'valid' END,
         f.organisation, f.workspace, f.invited_role, f.invited_email, f.inviter
    FROM found f
  UNION ALL
  SELECT 'invalid', NULL, NULL, NULL, NULL, NULL WHERE NOT EXISTS (SELECT 1 FROM found)
$$
"""
INVITER_NAME = """
CREATE OR REPLACE FUNCTION core.inviter_name(p_invitation uuid) RETURNS text
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$ SELECT u.display_name FROM core.invitation i JOIN core.app_user u ON u.id = i.invited_by
       WHERE i.id = p_invitation
         AND (i.workspace_id = core.current_workspace() OR core.is_org_admin(i.organisation_id)) $$
"""
NEW = {"core.accept_invitation(text)": ACCEPT_INVITATION, "core.invitation_preview(text)": INVITATION_PREVIEW}
OLD = {
    "core.accept_invitation(bytea)": ("p3_11", "ACCEPT_INVITATION"),
    "core.invitation_preview(bytea)": ("p3_10", "INVITATION_PREVIEW"),
}


def upgrade() -> None:
    for signature in OLD:
        op.execute(f"DROP FUNCTION {signature}")
    for signature, body in NEW.items():
        op.execute(body)
        for statement in hand_to_definer(signature, ["cs_app"]):
            op.execute(statement)
    op.execute(INVITER_NAME)


def downgrade() -> None:
    op.execute(earlier_function("p3_10", "INVITER_NAME"))
    for signature in NEW:
        op.execute(f"DROP FUNCTION {signature}")
    for signature, (earlier, constant) in OLD.items():
        op.execute(earlier_function(earlier, constant))
        for statement in hand_to_definer(signature, ["cs_app"]):
            op.execute(statement)


# Acceptance and preview take the raw token and hash it inside; the inviter's name only within its scope.
