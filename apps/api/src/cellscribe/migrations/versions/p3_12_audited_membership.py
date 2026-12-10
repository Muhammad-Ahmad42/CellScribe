from alembic import op

from cellscribe.core.db.definer import hand_to_definer
from cellscribe.core.db.history import earlier_function

revision = "p3_12"
down_revision = "p3_11"
branch_labels = None
depends_on = None

APPLY_SIGNATURE = "core.apply_membership(uuid, uuid, text, text)"
APPLY_MEMBERSHIP = """
CREATE FUNCTION core.apply_membership(p_workspace uuid, p_user uuid, p_role text, p_action text)
  RETURNS boolean
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_organisation uuid;
  v_before text;
  v_changed boolean;
  v_action text := CASE WHEN p_role IS NULL THEN 'membership.ended' ELSE p_action END;
  v_seq bigint;
BEGIN
  SELECT w.organisation_id INTO v_organisation FROM core.workspace w WHERE w.id = p_workspace FOR UPDATE;
  IF NOT FOUND OR NOT core.is_org_admin(v_organisation) THEN
    RAISE EXCEPTION 'not-organisation-admin' USING ERRCODE = 'CS403';
  END IF;
  SELECT m.role INTO v_before FROM core.membership m
   WHERE m.workspace_id = p_workspace AND m.user_id = p_user AND m.ended_at IS NULL;
  IF p_role IS DISTINCT FROM 'workspace_admin' AND v_before = 'workspace_admin'
     AND NOT EXISTS (SELECT 1 FROM core.membership m
                      WHERE m.workspace_id = p_workspace AND m.user_id <> p_user
                        AND m.role = 'workspace_admin' AND m.ended_at IS NULL) THEN
    RAISE EXCEPTION 'last-workspace-admin' USING ERRCODE = 'CS409';
  END IF;
  IF p_role IS NULL THEN
    UPDATE core.membership SET ended_at = now(), version = version + 1
     WHERE workspace_id = p_workspace AND user_id = p_user AND ended_at IS NULL;
  ELSE
    INSERT INTO core.membership AS m (workspace_id, user_id, role) VALUES (p_workspace, p_user, p_role)
    ON CONFLICT (workspace_id, user_id) DO UPDATE
      SET role = EXCLUDED.role, ended_at = NULL, version = m.version + 1
      WHERE m.role IS DISTINCT FROM EXCLUDED.role OR m.ended_at IS NOT NULL;
  END IF;
  v_changed := FOUND;
  IF v_changed THEN
    v_seq := audit.append_event(p_workspace, v_action, 'user:' || p_user,
                                jsonb_build_object('role', p_role, 'previous_role', v_before));
    PERFORM audit.append_org_event(v_organisation, v_action, 'user:' || p_user,
                                   jsonb_build_object('workspace_id', p_workspace), p_workspace, v_seq);
  END IF;
  RETURN v_changed;
END $$
"""
CHANGE_MEMBERSHIP = """
CREATE OR REPLACE FUNCTION core.change_membership(p_workspace uuid, p_user uuid, p_role text) RETURNS boolean
  LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$ SELECT core.apply_membership(p_workspace, p_user, p_role, 'membership.changed') $$
"""
ASSIGN_WORKSPACE_ADMIN = """
CREATE OR REPLACE FUNCTION core.assign_workspace_admin(p_workspace uuid, p_user uuid) RETURNS boolean
  LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$ SELECT core.apply_membership(p_workspace, p_user, 'workspace_admin', 'membership.admin_assigned') $$
"""


def upgrade() -> None:
    op.execute(APPLY_MEMBERSHIP)
    for statement in hand_to_definer(APPLY_SIGNATURE, []):
        op.execute(statement)
    op.execute(CHANGE_MEMBERSHIP)
    op.execute(ASSIGN_WORKSPACE_ADMIN)


def downgrade() -> None:
    op.execute(earlier_function("mvp1_11", "ASSIGN_WORKSPACE_ADMIN"))
    op.execute(earlier_function("mvp1_11", "CHANGE_MEMBERSHIP"))
    op.execute(f"DROP FUNCTION {APPLY_SIGNATURE}")


# Membership changes and workspace admin assignments, audited on the workspace chain and the organisation's.
