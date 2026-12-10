from alembic import op

from cellscribe.core.db.history import earlier_function

revision = "p3_18"
down_revision = "p3_17"
branch_labels = None
depends_on = None

APPLY_MEMBERSHIP = """
CREATE OR REPLACE FUNCTION core.apply_membership(p_workspace uuid, p_user uuid, p_role text, p_action text)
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
  IF p_role IS NOT NULL THEN
    IF core.is_deactivated(v_organisation, p_user) THEN
      RAISE EXCEPTION 'person-deactivated' USING ERRCODE = 'CS409';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM core.membership m JOIN core.workspace w ON w.id = m.workspace_id
                    WHERE w.organisation_id = v_organisation AND m.user_id = p_user AND m.ended_at IS NULL)
       AND NOT EXISTS (SELECT 1 FROM core.org_admin a
                        WHERE a.organisation_id = v_organisation AND a.user_id = p_user) THEN
      RAISE EXCEPTION 'person-not-found' USING ERRCODE = 'CS404';
    END IF;
    IF EXISTS (SELECT 1 FROM core.membership m
                WHERE m.workspace_id = p_workspace AND m.user_id = p_user AND m.ended_at IS NOT NULL) THEN
      RAISE EXCEPTION 'membership-ended' USING ERRCODE = 'CS409';
    END IF;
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
      SET role = EXCLUDED.role, version = m.version + 1
      WHERE m.role IS DISTINCT FROM EXCLUDED.role AND m.ended_at IS NULL;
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


def upgrade() -> None:
    op.execute(APPLY_MEMBERSHIP)


def downgrade() -> None:
    op.execute(earlier_function("p3_12", "APPLY_MEMBERSHIP"))


# Memberships change only for active people of the organisation; an ended one returns by invitation only.
