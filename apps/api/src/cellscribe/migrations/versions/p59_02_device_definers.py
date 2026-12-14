from alembic import op

from cellscribe.core.db.definer import hand_to_definer

revision = "p59_02"
down_revision = "p59_01"
branch_labels = None
depends_on = None

HEAD = "LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp"
ISSUE = """
CREATE FUNCTION field.issue_enrolment_code(p_id uuid, p_owner uuid, p_code_hash bytea,
                                           p_expires_at timestamptz)
  RETURNS void @HEAD@
AS $$
DECLARE
  v_workspace uuid := core.current_workspace();
BEGIN
  IF v_workspace IS NULL OR NOT core.is_workspace_admin(v_workspace) THEN
    RAISE EXCEPTION 'not-workspace-admin' USING ERRCODE = 'CS403';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM core.membership m JOIN core.workspace w ON w.id = m.workspace_id
                  WHERE m.workspace_id = v_workspace AND m.user_id = p_owner AND m.ended_at IS NULL
                    AND m.role = 'field_engineer'
                    AND NOT core.is_deactivated(w.organisation_id, p_owner)) THEN
    RAISE EXCEPTION 'device-code-owner' USING ERRCODE = 'CS422';
  END IF;
  DELETE FROM field.enrolment_code
   WHERE code_hash = p_code_hash AND (used_at IS NOT NULL OR expires_at <= now());
  INSERT INTO field.enrolment_code (id, workspace_id, user_id, code_hash, issued_by, expires_at)
  VALUES (p_id, v_workspace, p_owner, p_code_hash, core.current_user_id(), p_expires_at);
  PERFORM audit.append_event(v_workspace, 'device.code_issued', 'enrolment_code:' || p_id,
            jsonb_build_object('owner_id', p_owner, 'expires_at', p_expires_at));
END $$
"""
LOOKUP_CODE = """
CREATE FUNCTION field.enrolment_code_lookup(p_code_hash bytea)
  RETURNS TABLE (workspace_id uuid, code_id uuid, user_id uuid)
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$ SELECT c.workspace_id, c.id, c.user_id FROM field.enrolment_code c
       WHERE c.code_hash = p_code_hash AND c.used_at IS NULL AND c.expires_at > now() $$
"""
ENROL = """
CREATE FUNCTION field.enrol_device(p_id uuid, p_code uuid, p_token_hash bytea, p_model text, p_os text,
                                   p_app text, p_platform text)
  RETURNS TABLE (device_id uuid, workspace_name text, user_name text) @HEAD@
AS $$
DECLARE
  v_code field.enrolment_code%ROWTYPE;
  v_device uuid;
BEGIN
  SELECT * INTO v_code FROM field.enrolment_code c WHERE c.id = p_code FOR UPDATE;
  IF NOT FOUND OR v_code.used_at IS NOT NULL OR v_code.expires_at <= now()
     OR v_code.user_id IS DISTINCT FROM core.current_user_id() OR NOT core.is_member(v_code.workspace_id) THEN
    RAISE EXCEPTION 'device-code-invalid' USING ERRCODE = 'CS422';
  END IF;
  IF EXISTS (SELECT 1 FROM field.device d WHERE d.token_hash = p_token_hash) THEN
    RAISE EXCEPTION 'device-token-taken' USING ERRCODE = 'CS422';
  END IF;
  SELECT d.id INTO v_device FROM field.device d
   WHERE d.workspace_id = v_code.workspace_id AND d.user_id = v_code.user_id AND d.revoked_at IS NULL
     AND d.platform = p_platform AND d.model = p_model
     AND (d.enrolled_at <= now() - interval '180 days'
          OR coalesce(d.last_used_at, d.enrolled_at) <= now() - interval '30 days')
   ORDER BY d.enrolled_at DESC LIMIT 1 FOR UPDATE;
  IF v_device IS NULL THEN
    v_device := p_id;
    INSERT INTO field.device (id, workspace_id, user_id, token_hash, model, os_version, app_version, platform)
    VALUES (v_device, v_code.workspace_id, v_code.user_id, p_token_hash, p_model, p_os, p_app, p_platform);
  ELSE
    UPDATE field.device SET token_hash = p_token_hash, os_version = p_os, app_version = p_app,
                            enrolled_at = now(), last_used_at = NULL
     WHERE id = v_device;
  END IF;
  UPDATE field.enrolment_code SET used_at = now(), device_id = v_device WHERE id = p_code;
  PERFORM audit.append_event(v_code.workspace_id, 'device.enrolled', 'device:' || v_device,
            jsonb_build_object('model', p_model, 'platform', p_platform, 'app_version', p_app,
                               'renewed', v_device <> p_id));
  RETURN QUERY SELECT v_device, w.name, u.display_name FROM core.workspace w, core.app_user u
                WHERE w.id = v_code.workspace_id AND u.id = v_code.user_id;
END $$
"""
LOOKUP_DEVICE = """
CREATE FUNCTION field.device_lookup(p_token_hash bytea)
  RETURNS TABLE (workspace_id uuid, user_id uuid, device_id uuid, state text) @HEAD@
AS $$
DECLARE
  v_device field.device%ROWTYPE;
BEGIN
  SELECT * INTO v_device FROM field.device d WHERE d.token_hash = p_token_hash FOR UPDATE;
  IF NOT FOUND THEN
    RETURN;
  END IF;
  IF v_device.revoked_at IS NULL AND NOT EXISTS (
       SELECT 1 FROM core.membership m JOIN core.workspace w ON w.id = m.workspace_id
        WHERE m.workspace_id = v_device.workspace_id AND m.user_id = v_device.user_id AND m.ended_at IS NULL
          AND NOT core.is_deactivated(w.organisation_id, m.user_id)) THEN
    UPDATE field.device SET revoked_at = now(), revoke_reason = 'membership_ended' WHERE id = v_device.id;
    PERFORM audit.append_event(v_device.workspace_id, 'device.revoked', 'device:' || v_device.id,
              jsonb_build_object('reason', 'membership_ended'));
    RETURN QUERY SELECT v_device.workspace_id, v_device.user_id, v_device.id, 'revoked'::text;
    RETURN;
  END IF;
  IF v_device.revoked_at IS NOT NULL THEN
    RETURN QUERY SELECT v_device.workspace_id, v_device.user_id, v_device.id, 'revoked'::text;
  ELSIF v_device.enrolled_at <= now() - interval '180 days'
        OR coalesce(v_device.last_used_at, v_device.enrolled_at) <= now() - interval '30 days' THEN
    RETURN QUERY SELECT v_device.workspace_id, v_device.user_id, v_device.id, 'expired'::text;
  ELSE
    UPDATE field.device SET last_used_at = now()
     WHERE id = v_device.id AND (last_used_at IS NULL OR last_used_at < now() - interval '1 minute');
    RETURN QUERY SELECT v_device.workspace_id, v_device.user_id, v_device.id, 'active'::text;
  END IF;
END $$
"""
REVOKE = """
CREATE FUNCTION field.revoke_device(p_device uuid, p_reason text) RETURNS boolean @HEAD@
AS $$
DECLARE
  v_workspace uuid := core.current_workspace();
BEGIN
  IF p_reason NOT IN ('admin', 'sign_out') THEN
    RAISE EXCEPTION 'device-revoke-reason' USING ERRCODE = 'CS400';
  END IF;
  UPDATE field.device d SET revoked_at = now(), revoked_by = core.current_user_id(), revoke_reason = p_reason
   WHERE d.id = p_device AND d.workspace_id = v_workspace AND d.revoked_at IS NULL
     AND ((p_reason = 'admin' AND core.is_workspace_admin(v_workspace))
          OR (p_reason = 'sign_out' AND d.user_id = core.current_user_id()));
  IF NOT FOUND THEN
    RETURN false;
  END IF;
  PERFORM audit.append_event(v_workspace, CASE p_reason WHEN 'admin' THEN 'device.revoked'
                                          ELSE 'device.signed_out' END,
            'device:' || p_device, jsonb_build_object('reason', p_reason));
  RETURN true;
END $$
"""
FUNCTIONS = {
    "field.issue_enrolment_code(uuid, uuid, bytea, timestamptz)": ISSUE,
    "field.enrolment_code_lookup(bytea)": LOOKUP_CODE,
    "field.enrol_device(uuid, uuid, bytea, text, text, text, text)": ENROL,
    "field.device_lookup(bytea)": LOOKUP_DEVICE,
    "field.revoke_device(uuid, text)": REVOKE,
}


def upgrade() -> None:
    for signature, body in FUNCTIONS.items():
        op.execute(body.replace("@HEAD@", HEAD))
        for statement in hand_to_definer(signature, ["cs_app"]):
            op.execute(statement)


def downgrade() -> None:
    for signature in reversed(list(FUNCTIONS)):
        op.execute(f"DROP FUNCTION {signature}")


# Batch 5.9 device definers: issue a code, find a code or token by hash, enrol, and revoke, each audited.
