from alembic import op

from cellscribe.core.db.definer import hand_to_definer

revision = "p58_03"
down_revision = "p58_02"
branch_labels = None
depends_on = None

GUARD = """
  IF NOT core.is_org_admin(p_organisation) THEN
    RAISE EXCEPTION 'not-organisation-admin' USING ERRCODE = 'CS403';
  END IF;"""
CANDIDATES = """
CREATE FUNCTION core.membership_candidates(p_organisation uuid, p_workspace uuid)
  RETURNS TABLE (user_id uuid, display_name text, email text)
  LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
BEGIN@GUARD@
  RETURN QUERY
  SELECT u.id, u.display_name, u.email FROM core.app_user u
   WHERE (EXISTS (SELECT 1 FROM core.membership m JOIN core.workspace w ON w.id = m.workspace_id
                   WHERE w.organisation_id = p_organisation AND m.user_id = u.id AND m.ended_at IS NULL)
          OR EXISTS (SELECT 1 FROM core.org_admin a WHERE a.organisation_id = p_organisation AND a.user_id
              = u.id))
     AND NOT core.is_deactivated(p_organisation, u.id)
     AND NOT EXISTS (SELECT 1 FROM core.membership m WHERE m.workspace_id = p_workspace AND m.user_id = u.id)
   ORDER BY lower(u.display_name), u.id;
END $$
""".replace("@GUARD@", GUARD)
ORG_USERS = """
CREATE FUNCTION core.org_users_page(p_organisation uuid, p_cursor uuid, p_limit integer)
  RETURNS TABLE (user_id uuid, display_name text, email text, workspaces integer, approver_duties integer,
                 is_org_admin boolean, deactivated boolean)
  LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_name text := (SELECT lower(c.display_name) FROM core.app_user c WHERE c.id = p_cursor);
BEGIN@GUARD@
  RETURN QUERY
  SELECT u.id, u.display_name, u.email,
         (SELECT count(*)::integer FROM core.membership m JOIN core.workspace w ON w.id = m.workspace_id
           WHERE w.organisation_id = p_organisation AND m.user_id = u.id AND m.ended_at IS NULL),
         ((SELECT count(*) FROM workflow.approver_assignment s JOIN core.workspace w ON w.id = s.workspace_id
            WHERE w.organisation_id = p_organisation AND s.user_id = u.id)
          + (SELECT count(*) FROM workflow.approver_group_member g JOIN core.workspace w ON w.id =
              g.workspace_id
              WHERE w.organisation_id = p_organisation AND g.user_id = u.id))::integer,
         EXISTS (SELECT 1 FROM core.org_admin a WHERE a.organisation_id = p_organisation AND a.user_id =
             u.id),
         core.is_deactivated(p_organisation, u.id)
    FROM core.app_user u
   WHERE (EXISTS (SELECT 1 FROM core.membership m JOIN core.workspace w ON w.id = m.workspace_id
                   WHERE w.organisation_id = p_organisation AND m.user_id = u.id)
          OR EXISTS (SELECT 1 FROM core.org_admin a WHERE a.organisation_id = p_organisation AND a.user_id
              = u.id))
     AND (p_cursor IS NULL OR (lower(u.display_name), u.id) > (v_name, p_cursor))
   ORDER BY lower(u.display_name), u.id
   LIMIT least(greatest(coalesce(p_limit, 50), 1), 200);
END $$
""".replace("@GUARD@", GUARD)
ORG_INVITATIONS = """
CREATE FUNCTION core.org_invitations_page(p_organisation uuid, p_cursor uuid, p_limit integer)
  RETURNS TABLE (id uuid, kind text, workspace_id uuid, role text, email text, state text,
                 created_at timestamptz, expires_at timestamptz, total bigint)
  LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_at timestamptz := (SELECT c.created_at FROM core.invitation c WHERE c.id = p_cursor);
BEGIN@GUARD@
  RETURN QUERY
  SELECT i.id, i.kind, i.workspace_id, i.role, i.email,
         CASE WHEN i.accepted_at IS NOT NULL THEN 'accepted' WHEN i.revoked_at IS NOT NULL THEN 'withdrawn'
              WHEN i.expires_at <= now() THEN 'expired' ELSE 'open' END,
         i.created_at, i.expires_at, count(*) OVER ()
    FROM core.invitation i
   WHERE i.organisation_id = p_organisation
     AND (p_cursor IS NULL OR (i.created_at, i.id) < (v_at, p_cursor))
   ORDER BY i.created_at DESC, i.id DESC
   LIMIT least(greatest(coalesce(p_limit, 50), 1), 200);
END $$
""".replace("@GUARD@", GUARD)
FUNCTIONS = {
    "core.membership_candidates(uuid, uuid)": CANDIDATES,
    "core.org_users_page(uuid, uuid, integer)": ORG_USERS,
    "core.org_invitations_page(uuid, uuid, integer)": ORG_INVITATIONS,
}


def upgrade() -> None:
    for signature, body in FUNCTIONS.items():
        op.execute(body)
        for statement in hand_to_definer(signature, ["cs_app"]):
            op.execute(statement)


def downgrade() -> None:
    for signature in reversed(list(FUNCTIONS)):
        op.execute(f"DROP FUNCTION {signature}")


# Batch 5.8: organisation-admin pages of membership candidates, people with approver duties, invitations.
