from alembic import op

from cellscribe.core.db.definer import hand_to_definer

revision = "p58_09"
down_revision = "p57_05"
branch_labels = None
depends_on = None

CREATE_WORKSPACE = """
CREATE FUNCTION core.create_workspace(
    p_id uuid, p_organisation uuid, p_name text, p_operator text, p_region text, p_zone text,
    p_data_region text)
  RETURNS uuid
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_user uuid := core.current_user_id();
  v_seq bigint;
BEGIN
  IF NOT core.is_org_admin(p_organisation) THEN
    RAISE EXCEPTION 'not-organisation-admin' USING ERRCODE = 'CS403';
  END IF;
  IF length(btrim(coalesce(p_name, ''))) NOT BETWEEN 2 AND 120 OR coalesce(p_data_region, '') = ''
     OR NOT EXISTS (SELECT 1 FROM pg_timezone_names z WHERE z.name = p_zone) THEN
    RAISE EXCEPTION 'workspace-invalid' USING ERRCODE = 'CS400';
  END IF;
  INSERT INTO core.workspace (id, organisation_id, name, time_zone, data_region, operator_name, region)
  VALUES (p_id, p_organisation, btrim(p_name), p_zone, p_data_region, nullif(btrim(p_operator), ''),
          nullif(btrim(p_region), ''));
  INSERT INTO core.membership (workspace_id, user_id, role) VALUES (p_id, v_user, 'workspace_admin');
  INSERT INTO core.workspace_zone (workspace_id, time_zone, effective_on, set_by)
  VALUES (p_id, p_zone, (now() AT TIME ZONE p_zone)::date, v_user);
  v_seq := audit.append_event(p_id, 'membership.admin_assigned', 'user:' || v_user,
                              jsonb_build_object('role', 'workspace_admin'));
  PERFORM audit.append_org_event(p_organisation, 'workspace.created', 'workspace:' || p_id,
                                 jsonb_build_object('name', btrim(p_name)), p_id, v_seq);
  RETURN p_id;
END $$
"""
UPDATE_ORGANISATION = """
CREATE FUNCTION core.update_organisation(p_organisation uuid, p_name text, p_version integer) RETURNS integer
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_version integer;
BEGIN
  IF NOT core.is_org_admin(p_organisation) THEN
    RAISE EXCEPTION 'not-organisation-admin' USING ERRCODE = 'CS403';
  END IF;
  IF length(btrim(coalesce(p_name, ''))) NOT BETWEEN 2 AND 120 THEN
    RAISE EXCEPTION 'organisation-invalid' USING ERRCODE = 'CS400';
  END IF;
  UPDATE core.organisation SET name = btrim(p_name), version = version + 1
   WHERE id = p_organisation AND version = p_version RETURNING version INTO v_version;
  IF v_version IS NOT NULL THEN
    PERFORM audit.append_org_event(p_organisation, 'organisation.updated', 'organisation:' || p_organisation,
                                   jsonb_build_object('name', btrim(p_name)), NULL, NULL);
  END IF;
  RETURN v_version;
END $$
"""
FUNCTIONS = {
    "core.create_workspace(uuid, uuid, text, text, text, text, text)": CREATE_WORKSPACE,
    "core.update_organisation(uuid, text, integer)": UPDATE_ORGANISATION,
}


def upgrade() -> None:
    for signature, body in FUNCTIONS.items():
        op.execute(body)
        for statement in hand_to_definer(signature, ["cs_app"]):
            op.execute(statement)


def downgrade() -> None:
    for signature in reversed(list(FUNCTIONS)):
        op.execute(f"DROP FUNCTION {signature}")


# Batch 5.8: workspaces and organisations created and updated by definer, audited on the organisation's chain.
