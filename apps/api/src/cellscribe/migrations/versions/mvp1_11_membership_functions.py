from alembic import op

from cellscribe.core.db.definer import hand_to_definer

revision = "mvp1_11"
down_revision = "mvp1_10"
branch_labels = None
depends_on = None

CHANGE_MEMBERSHIP = """
CREATE FUNCTION core.change_membership(p_workspace uuid, p_user uuid, p_role text) RETURNS boolean
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_organisation uuid;
BEGIN
  SELECT w.organisation_id INTO v_organisation FROM core.workspace w WHERE w.id = p_workspace FOR UPDATE;
  IF NOT FOUND OR NOT core.is_org_admin(v_organisation) THEN
    RAISE EXCEPTION 'not-organisation-admin' USING ERRCODE = 'CS403';
  END IF;
  IF p_role IS DISTINCT FROM 'workspace_admin'
     AND EXISTS (SELECT 1 FROM core.membership m
                  WHERE m.workspace_id = p_workspace AND m.user_id = p_user
                    AND m.role = 'workspace_admin' AND m.ended_at IS NULL)
     AND NOT EXISTS (SELECT 1 FROM core.membership m
                      WHERE m.workspace_id = p_workspace AND m.user_id <> p_user
                        AND m.role = 'workspace_admin' AND m.ended_at IS NULL) THEN
    RAISE EXCEPTION 'last-workspace-admin' USING ERRCODE = 'CS409';
  END IF;
  IF p_role IS NULL THEN
    UPDATE core.membership SET ended_at = now(), version = version + 1
     WHERE workspace_id = p_workspace AND user_id = p_user AND ended_at IS NULL;
    RETURN FOUND;
  END IF;
  INSERT INTO core.membership AS m (workspace_id, user_id, role) VALUES (p_workspace, p_user, p_role)
  ON CONFLICT (workspace_id, user_id) DO UPDATE
    SET role = EXCLUDED.role, ended_at = NULL, version = m.version + 1
    WHERE m.role IS DISTINCT FROM EXCLUDED.role OR m.ended_at IS NOT NULL;
  RETURN FOUND;
END $$
"""
ASSIGN_WORKSPACE_ADMIN = """
CREATE FUNCTION core.assign_workspace_admin(p_workspace uuid, p_user uuid) RETURNS boolean
  LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$ SELECT core.change_membership(p_workspace, p_user, 'workspace_admin') $$
"""
FUNCTIONS = {
    "core.change_membership(uuid, uuid, text)": CHANGE_MEMBERSHIP,
    "core.assign_workspace_admin(uuid, uuid)": ASSIGN_WORKSPACE_ADMIN,
}


def upgrade() -> None:
    for signature, body in FUNCTIONS.items():
        op.execute(body)
        for statement in hand_to_definer(signature, ["cs_app"]):
            op.execute(statement)


def downgrade() -> None:
    for signature in reversed(list(FUNCTIONS)):
        op.execute(f"DROP FUNCTION {signature}")


# MVP-1: an organisation admin adds, changes or ends a membership, never leaving a workspace without an admin.
