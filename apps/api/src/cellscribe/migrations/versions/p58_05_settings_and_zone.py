from alembic import op

from cellscribe.core.db.definer import hand_to_definer

revision = "p58_05"
down_revision = "p58_04"
branch_labels = None
depends_on = None

ADMIN = """
  SELECT w.organisation_id INTO v_organisation FROM core.workspace w WHERE w.id = p_workspace;
  IF v_organisation IS NULL OR NOT (core.is_org_admin(v_organisation) OR
      core.is_workspace_admin(p_workspace)) THEN
    RAISE EXCEPTION 'not-workspace-admin' USING ERRCODE = 'CS403';
  END IF;"""
UPDATE_SETTINGS = """
CREATE FUNCTION core.update_workspace_settings(
    p_workspace uuid, p_name text, p_operator_name text, p_region text, p_settings jsonb, p_version integer)
  RETURNS integer
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_organisation uuid;
  v_version integer;
BEGIN@ADMIN@
  UPDATE core.workspace SET name = coalesce(nullif(btrim(p_name), ''), name),
         operator_name = coalesce(p_operator_name, operator_name), region = coalesce(p_region, region),
         settings = settings || coalesce(p_settings, '{}'::jsonb), version = version + 1
   WHERE id = p_workspace AND version = p_version RETURNING version INTO v_version;
  IF v_version IS NOT NULL THEN
    PERFORM audit.append_event(p_workspace, 'workspace.settings_updated', 'workspace:' || p_workspace,
        '{}'::jsonb);
  END IF;
  RETURN v_version;
END $$
""".replace("@ADMIN@", ADMIN)
SET_ZONE = """
CREATE FUNCTION core.set_workspace_zone(p_workspace uuid, p_zone text, p_version integer) RETURNS date
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_workspace core.workspace%ROWTYPE;
  v_day date;
BEGIN
  SELECT * INTO v_workspace FROM core.workspace w WHERE w.id = p_workspace FOR UPDATE;
  IF NOT FOUND OR NOT core.is_org_admin(v_workspace.organisation_id) THEN
    RAISE EXCEPTION 'not-organisation-admin' USING ERRCODE = 'CS403';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_timezone_names z WHERE z.name = p_zone) THEN
    RAISE EXCEPTION 'zone-invalid' USING ERRCODE = 'CS400';
  END IF;
  IF v_workspace.version <> p_version THEN
    RETURN NULL;
  END IF;
  v_day := (now() AT TIME ZONE v_workspace.time_zone)::date + 1;
  INSERT INTO core.workspace_zone (workspace_id, time_zone, effective_on, set_by)
  VALUES (p_workspace, p_zone, v_day, core.current_user_id())
  ON CONFLICT (workspace_id, effective_on) DO UPDATE
    SET time_zone = EXCLUDED.time_zone, set_by = EXCLUDED.set_by, set_at = now();
  UPDATE core.workspace SET version = version + 1 WHERE id = p_workspace;
  PERFORM core.insert_job(p_workspace, p_workspace::text, 'zone_switch',
                          jsonb_build_object('workspace_id', p_workspace, 'effective_on', v_day),
                          'zone_switch:' || v_day || ':' || p_zone, v_day::timestamp AT TIME ZONE
                              v_workspace.time_zone);
  PERFORM audit.append_event(p_workspace, 'workspace.zone_set', 'workspace:' || p_workspace,
                             jsonb_build_object('time_zone', p_zone, 'effective_on', v_day));
  RETURN v_day;
END $$
"""
APPLY_ZONE = """
CREATE FUNCTION core.apply_zone(p_workspace uuid) RETURNS boolean
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_zone text;
BEGIN
  SELECT z.time_zone INTO v_zone FROM core.workspace_zone z
   WHERE z.workspace_id = p_workspace AND z.effective_on <= (now() AT TIME ZONE z.time_zone)::date
   ORDER BY z.effective_on DESC LIMIT 1;
  UPDATE core.workspace SET time_zone = v_zone, version = version + 1
   WHERE id = p_workspace AND v_zone IS NOT NULL AND time_zone <> v_zone;
  RETURN FOUND;
END $$
"""
SET_SKIP = """
CREATE FUNCTION core.set_setup_skip(p_workspace uuid, p_step text, p_skipped boolean, p_version integer)
  RETURNS integer
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_organisation uuid;
  v_version integer;
BEGIN@ADMIN@
  IF p_step IS NULL OR p_step !~ '^[a-z][a-z0-9_]{0,40}$' OR p_skipped IS NULL THEN
    RAISE EXCEPTION 'setup-step-invalid' USING ERRCODE = 'CS400';
  END IF;
  UPDATE core.workspace w SET version = w.version + 1,
         settings = jsonb_set(w.settings, '{setup_skips}', (
           SELECT coalesce(jsonb_agg(s.x ORDER BY s.x), '[]'::jsonb) FROM (
             SELECT e AS x FROM jsonb_array_elements_text(coalesce(w.settings -> 'setup_skips', '[]')) e
              WHERE e <> p_step
             UNION SELECT p_step WHERE p_skipped) s))
   WHERE w.id = p_workspace AND w.version = p_version RETURNING w.version INTO v_version;
  RETURN v_version;
END $$
""".replace("@ADMIN@", ADMIN)
FUNCTIONS = {
    "core.update_workspace_settings(uuid, text, text, text, jsonb, integer)": (UPDATE_SETTINGS, ["cs_app"]),
    "core.set_workspace_zone(uuid, text, integer)": (SET_ZONE, ["cs_app"]),
    "core.apply_zone(uuid)": (APPLY_ZONE, ["cs_scheduler"]),
    "core.set_setup_skip(uuid, text, boolean, integer)": (SET_SKIP, ["cs_app"]),
}


def upgrade() -> None:
    op.execute("REVOKE INSERT, UPDATE ON core.workspace_zone FROM cs_app")
    for signature, (body, roles) in FUNCTIONS.items():
        op.execute(body)
        for statement in hand_to_definer(signature, roles):
            op.execute(statement)


def downgrade() -> None:
    for signature in reversed(list(FUNCTIONS)):
        op.execute(f"DROP FUNCTION {signature}")
    op.execute("GRANT INSERT, UPDATE ON core.workspace_zone TO cs_app")


# Batch 5.8: settings, the zone switch and setup skips by definer; the app no longer writes zones.
