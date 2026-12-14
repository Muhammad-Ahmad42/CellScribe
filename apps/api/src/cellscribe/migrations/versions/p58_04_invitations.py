from alembic import op

from cellscribe.core.db.definer import hand_to_definer
from cellscribe.core.db.history import earlier_function, earlier_module

revision = "p58_04"
down_revision = "p58_03"
branch_labels = None
depends_on = None

PREVIEW = """
CREATE FUNCTION core.invitation_preview(p_token text)
  RETURNS TABLE (state text, organisation_name text, workspace_name text, role text, email text,
                 inviter_name text, kind text, account_exists boolean)
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
  WITH found AS (
    SELECT i.accepted_at, i.expires_at, i.role AS invited_role, i.email AS invited_email, i.kind AS
        invited_kind,
           o.name AS organisation, w.name AS workspace, u.display_name AS inviter
      FROM core.invitation i
      JOIN core.organisation o ON o.id = i.organisation_id
      LEFT JOIN core.workspace w ON w.id = i.workspace_id
      LEFT JOIN core.app_user u ON u.id = i.invited_by
     WHERE coalesce(p_token, '') <> '' AND i.token_hash = sha256(convert_to(p_token, 'UTF8'))
       AND i.revoked_at IS NULL)
  SELECT CASE WHEN f.accepted_at IS NOT NULL THEN 'used' WHEN f.expires_at <= now() THEN 'expired' ELSE
      'valid' END,
         f.organisation, f.workspace, f.invited_role, f.invited_email, f.inviter, f.invited_kind,
         EXISTS (SELECT 1 FROM core.app_user a WHERE lower(a.email) = lower(f.invited_email))
    FROM found f
  UNION ALL
  SELECT 'invalid', NULL, NULL, NULL, NULL, NULL, NULL, NULL WHERE NOT EXISTS (SELECT 1 FROM found)
$$
"""
RESEND = """
CREATE FUNCTION core.resend_invitation(p_invitation uuid) RETURNS timestamptz
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_found core.invitation := core.open_invitation(p_invitation);
  v_expires timestamptz := now() + interval '7 days';
BEGIN
  IF v_found.revoked_at IS NOT NULL OR v_found.accepted_at IS NOT NULL THEN
    RAISE EXCEPTION 'invitation-invalid' USING ERRCODE = 'CS404';
  END IF;
  UPDATE core.invitation SET created_at = now(), expires_at = v_expires, token_hash = NULL WHERE id =
      p_invitation;
  PERFORM core.audit_invitation(p_invitation, v_found.organisation_id, v_found.workspace_id,
                                'invitation.reissued', jsonb_build_object('expires_at', v_expires));
  RETURN v_expires;
END $$
"""
INVITE_ORG_ADMIN = """
CREATE FUNCTION core.invite_org_admin(p_organisation uuid, p_email text) RETURNS uuid
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_id uuid := uuidv7();
BEGIN
  IF coalesce(p_email, '') NOT LIKE '%_@_%' OR NOT EXISTS (SELECT 1 FROM core.organisation o WHERE o.id =
      p_organisation) THEN
    RAISE EXCEPTION 'invitation-incomplete' USING ERRCODE = 'CS400';
  END IF;
  INSERT INTO core.invitation (id, kind, organisation_id, email, expires_at)
  VALUES (v_id, 'organisation_admin', p_organisation, btrim(p_email), now() + interval '7 days');
  PERFORM audit.append_org_event(p_organisation, 'invitation.created', 'invitation:' || v_id,
                                 jsonb_build_object('kind', 'organisation_admin'), NULL, NULL);
  PERFORM core.insert_job(NULL, 'platform', 'send_org', jsonb_build_object('invitation_id', v_id),
                          'send_org:' || v_id, now());
  RETURN v_id;
END $$
"""
NEW = {
    "core.invitation_preview(text)": (PREVIEW, ["cs_app"]),
    "core.resend_invitation(uuid)": (RESEND, ["cs_app"]),
    "core.invite_org_admin(uuid, text)": (INVITE_ORG_ADMIN, ["cs_operator"]),
}
ACCEPT = "core.accept_invitation(text)"
CREATE = "core.create_invitation(uuid, uuid, text, text)"


def _swap(body: str, pairs: list[tuple[str, str]]) -> str:
    for old, new in pairs:
        if body.count(old) != 1:
            raise LookupError(old)
        body = body.replace(old, new)
    return body


def _accept() -> str:
    return _swap(
        earlier_function("p3_20", "ACCEPT_INVITATION"),
        [
            ("RETURNS uuid", "RETURNS TABLE (joined text, target_id uuid)"),
            (
                "  IF NOT coalesce(v_verified, false) "
                "OR lower(v_email) IS DISTINCT FROM lower(v_invitation.email) THEN\n"
                "    RAISE EXCEPTION 'invitation-invalid' USING ERRCODE = 'CS404';\n  END IF;",
                "  IF NOT coalesce(v_verified, false) THEN\n"
                "    RAISE EXCEPTION 'invitation-unverified' USING ERRCODE = 'CS403';\n  END IF;\n"
                "  IF lower(v_email) IS DISTINCT FROM lower(v_invitation.email) THEN\n"
                "    RAISE EXCEPTION 'invitation-address-wrong' USING ERRCODE = 'CS403';\n  END IF;",
            ),
            (
                "RETURN coalesce(v_invitation.workspace_id, v_invitation.organisation_id);",
                "RETURN QUERY SELECT CASE WHEN v_invitation.workspace_id IS NULL\n"
                "                           THEN 'organisation' ELSE 'workspace' END,\n"
                "                      coalesce(v_invitation.workspace_id, v_invitation.organisation_id);",
            ),
        ],
    )


def _create() -> str:
    return _swap(
        earlier_function("p3_19", "CREATE_INVITATION"),
        [
            ("RETURNS TABLE (invitation_id uuid, token text)", "RETURNS uuid"),
            ("  v_token text := core.new_invitation_token();\n", ""),
            (
                "invited_by, token_hash,\n                               expires_at)",
                "invited_by, expires_at)",
            ),
            (
                "core.current_user_id(),\n          sha256(convert_to(v_token, 'UTF8')), v_expires);",
                "core.current_user_id(), v_expires);",
            ),
            ("RETURN QUERY SELECT v_id, v_token;", "RETURN v_id;"),
        ],
    )


def upgrade() -> None:
    op.execute("GRANT INSERT, UPDATE ON core.workspace_zone TO cs_definer")
    op.execute("DROP FUNCTION core.invitation_preview(text)")
    for signature in (ACCEPT, CREATE):
        op.execute(f"DROP FUNCTION {signature}")
    for signature, body in ((ACCEPT, _accept()), (CREATE, _create())):
        op.execute(body)
        for statement in hand_to_definer(signature, ["cs_app"]):
            op.execute(statement)
    for signature, (body, roles) in NEW.items():
        op.execute(body)
        for statement in hand_to_definer(signature, roles):
            op.execute(statement)


def downgrade() -> None:
    for signature in reversed(list(NEW)):
        op.execute(f"DROP FUNCTION {signature}")
    for signature in (CREATE, ACCEPT):
        op.execute(f"DROP FUNCTION {signature}")
    old = {
        CREATE: earlier_module("p3_19").CREATE_INVITATION,
        ACCEPT: earlier_module("p3_20").ACCEPT_INVITATION,
        "core.invitation_preview(text)": earlier_module("p3_20").INVITATION_PREVIEW,
    }
    for signature, body in old.items():
        op.execute(body)
        for statement in hand_to_definer(signature, ["cs_app"]):
            op.execute(statement)
    op.execute("REVOKE INSERT, UPDATE ON core.workspace_zone FROM cs_definer")


# Batch 5.8: invitations that leave the token to the send job, their resend and the organisation-admin invite.
