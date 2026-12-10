from alembic import op

from cellscribe.core.db.definer import hand_to_definer
from cellscribe.core.db.history import earlier_function

revision = "p3_17"
down_revision = "p3_16"
branch_labels = None
depends_on = None

END_SIGNATURE = "core.end_org_memberships(uuid, uuid)"
END_ORG_MEMBERSHIPS = """
CREATE FUNCTION core.end_org_memberships(p_organisation uuid, p_user uuid) RETURNS uuid[]
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_workspace uuid;
  v_role text;
  v_ended uuid[] := '{}';
BEGIN
  IF EXISTS (SELECT 1 FROM core.membership m JOIN core.workspace w ON w.id = m.workspace_id
              WHERE w.organisation_id = p_organisation AND m.user_id = p_user
                AND m.role = 'workspace_admin' AND m.ended_at IS NULL
                AND NOT EXISTS (SELECT 1 FROM core.membership o
                                 WHERE o.workspace_id = m.workspace_id AND o.user_id <> p_user
                                   AND o.role = 'workspace_admin' AND o.ended_at IS NULL)) THEN
    RAISE EXCEPTION 'last-workspace-admin' USING ERRCODE = 'CS409';
  END IF;
  FOR v_workspace, v_role IN
    UPDATE core.membership m SET ended_at = now(), version = m.version + 1
      FROM core.workspace w
     WHERE w.id = m.workspace_id AND w.organisation_id = p_organisation
       AND m.user_id = p_user AND m.ended_at IS NULL
    RETURNING m.workspace_id, m.role
  LOOP
    PERFORM audit.append_event(v_workspace, 'membership.ended', 'user:' || p_user,
              jsonb_build_object('role', NULL, 'previous_role', v_role, 'reason', 'deactivated'));
    v_ended := v_ended || v_workspace;
  END LOOP;
  RETURN v_ended;
END $$
"""
SET_DEACTIVATION = """
CREATE OR REPLACE FUNCTION core.set_deactivation(p_organisation uuid, p_user uuid, p_active boolean)
  RETURNS boolean
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_mark core.deactivation%ROWTYPE;
  v_switch boolean;
  v_ended uuid[] := '{}';
BEGIN
  IF NOT core.is_org_admin(p_organisation) THEN
    RAISE EXCEPTION 'not-organisation-admin' USING ERRCODE = 'CS403';
  END IF;
  IF p_active IS NULL OR p_user = core.current_user_id() THEN
    RAISE EXCEPTION 'deactivation-invalid' USING ERRCODE = 'CS400';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM core.membership m JOIN core.workspace w ON w.id = m.workspace_id
                  WHERE w.organisation_id = p_organisation AND m.user_id = p_user)
     AND NOT EXISTS (SELECT 1 FROM core.org_admin a
                      WHERE a.organisation_id = p_organisation AND a.user_id = p_user) THEN
    RAISE EXCEPTION 'person-not-found' USING ERRCODE = 'CS404';
  END IF;
  PERFORM 1 FROM core.workspace w WHERE w.organisation_id = p_organisation ORDER BY w.id FOR UPDATE;
  PERFORM 1 FROM core.app_user u WHERE u.id = p_user FOR UPDATE;
  SELECT * INTO v_mark FROM core.deactivation d
   WHERE d.organisation_id = p_organisation AND d.user_id = p_user FOR UPDATE;
  IF (FOUND AND v_mark.reactivated_at IS NULL) <> p_active THEN
    RETURN false;
  END IF;
  IF p_active THEN
    v_switch := v_mark.disabled_account;
    UPDATE core.deactivation SET reactivated_at = now(), reactivated_by = core.current_user_id()
     WHERE organisation_id = p_organisation AND user_id = p_user;
  ELSE
    IF EXISTS (SELECT 1 FROM core.org_admin a WHERE a.organisation_id = p_organisation AND a.user_id = p_user)
    THEN
      RAISE EXCEPTION 'organisation-admin-deactivation' USING ERRCODE = 'CS409';
    END IF;
    v_switch := NOT core.active_elsewhere(p_user, p_organisation);
    v_ended := core.end_org_memberships(p_organisation, p_user);
    INSERT INTO core.deactivation AS d (organisation_id, user_id, deactivated_by, disabled_account)
    VALUES (p_organisation, p_user, core.current_user_id(), v_switch)
    ON CONFLICT (organisation_id, user_id) DO UPDATE
      SET deactivated_at = now(), deactivated_by = EXCLUDED.deactivated_by,
          disabled_account = EXCLUDED.disabled_account, reactivated_at = NULL, reactivated_by = NULL;
  END IF;
  IF v_switch THEN
    PERFORM core.insert_job(NULL, 'platform', 'identity_sync',
                            jsonb_build_object('user_id', p_user, 'enabled', p_active), NULL, now());
  END IF;
  PERFORM audit.append_org_event(p_organisation,
            CASE WHEN p_active THEN 'person.reactivated' ELSE 'person.deactivated' END, 'user:' || p_user,
            jsonb_build_object('account_switched', v_switch, 'workspaces_left', to_jsonb(v_ended)),
            NULL, NULL);
  RETURN true;
END $$
"""


def upgrade() -> None:
    op.execute(END_ORG_MEMBERSHIPS)
    for statement in hand_to_definer(END_SIGNATURE, []):
        op.execute(statement)
    op.execute(SET_DEACTIVATION)


def downgrade() -> None:
    op.execute(earlier_function("p3_08", "SET_DEACTIVATION"))
    op.execute(f"DROP FUNCTION {END_SIGNATURE}")


# Deactivation ends the person's memberships in the organisation; never an admin nor a last workspace admin.
