from alembic import op

from cellscribe.core.db.history import earlier_function

revision = "p3_11"
down_revision = "p3_10"
branch_labels = None
depends_on = None

PROVISION_ORGANISATION = """
CREATE OR REPLACE FUNCTION core.provision_organisation(p_name text, p_first_admin_email text) RETURNS uuid
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_organisation uuid := uuidv7();
  v_invitation uuid := uuidv7();
BEGIN
  IF coalesce(btrim(p_name), '') = '' OR coalesce(p_first_admin_email, '') NOT LIKE '%_@_%' THEN
    RAISE EXCEPTION 'provisioning-incomplete' USING ERRCODE = 'CS400';
  END IF;
  INSERT INTO core.organisation (id, name) VALUES (v_organisation, btrim(p_name));
  PERFORM audit.append_org_event(v_organisation, 'organisation.provisioned',
                                 'organisation:' || v_organisation,
                                 jsonb_build_object('name', btrim(p_name)), NULL, NULL);
  INSERT INTO core.invitation (id, kind, organisation_id, email, expires_at)
  VALUES (v_invitation, 'organisation_admin', v_organisation, btrim(p_first_admin_email),
          now() + interval '7 days');
  PERFORM audit.append_org_event(v_organisation, 'invitation.created', 'invitation:' || v_invitation,
                                 jsonb_build_object('kind', 'organisation_admin'), NULL, NULL);
  RETURN v_organisation;
END $$
"""
ACCEPT_INVITATION = """
CREATE OR REPLACE FUNCTION core.accept_invitation(p_token_hash bytea) RETURNS uuid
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


def upgrade() -> None:
    op.execute(PROVISION_ORGANISATION)
    op.execute(ACCEPT_INVITATION)


def downgrade() -> None:
    op.execute(earlier_function("mvp1_10", "ACCEPT_INVITATION"))
    op.execute(earlier_function("mvp1_09", "PROVISION_ORGANISATION"))


# Provisioning opens the organisation chain; accepting an invitation is audited on its chains.
