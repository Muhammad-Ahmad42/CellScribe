from alembic import op

from cellscribe.core.db.definer import hand_to_definer

revision = "mvp1_10"
down_revision = "mvp1_09"
branch_labels = None
depends_on = None

SIGNATURE = "core.accept_invitation(bytea)"

ACCEPT_INVITATION = """
CREATE FUNCTION core.accept_invitation(p_token_hash bytea) RETURNS uuid
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_user uuid := core.current_user_id();
  v_invitation core.invitation%ROWTYPE;
  v_email text;
  v_verified boolean;
BEGIN
  SELECT * INTO v_invitation FROM core.invitation i
   WHERE i.token_hash = p_token_hash AND p_token_hash IS NOT NULL FOR UPDATE;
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
  IF v_invitation.kind = 'member' THEN
    INSERT INTO core.membership AS m (workspace_id, user_id, role)
    VALUES (v_invitation.workspace_id, v_user, v_invitation.role)
    ON CONFLICT (workspace_id, user_id) DO UPDATE
      SET role = EXCLUDED.role, ended_at = NULL, version = m.version + 1
      WHERE m.ended_at IS NOT NULL;
  ELSE
    INSERT INTO core.org_admin (organisation_id, user_id)
    VALUES (v_invitation.organisation_id, v_user)
    ON CONFLICT DO NOTHING;
  END IF;
  UPDATE core.invitation SET accepted_at = now(), accepted_user_id = v_user
   WHERE id = v_invitation.id;
  RETURN coalesce(v_invitation.workspace_id, v_invitation.organisation_id);
END $$
"""


def upgrade() -> None:
    op.execute(ACCEPT_INVITATION)
    for statement in hand_to_definer(SIGNATURE, ["cs_app"]):
        op.execute(statement)


def downgrade() -> None:
    op.execute(f"DROP FUNCTION {SIGNATURE}")


# MVP-1: accepts an invitation for the signed-in, verified, matching address, once and before it expires.
