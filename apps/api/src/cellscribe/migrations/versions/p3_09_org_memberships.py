from alembic import op

from cellscribe.core.db.definer import hand_to_definer

revision = "p3_09"
down_revision = "p3_08"
branch_labels = None
depends_on = None

ORG_MEMBERSHIPS = """
CREATE FUNCTION core.org_memberships(p_organisation uuid, p_cursor text, p_workspace uuid DEFAULT NULL)
  RETURNS TABLE (workspace_id uuid, user_id uuid, display_name text, role text)
  LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_after_workspace uuid;
  v_after_user uuid;
BEGIN
  IF NOT core.is_org_admin(p_organisation) THEN
    RAISE EXCEPTION 'not-organisation-admin' USING ERRCODE = 'CS403';
  END IF;
  IF p_cursor IS NOT NULL THEN
    BEGIN
      IF p_cursor !~ '^[0-9a-f-]{36}/[0-9a-f-]{36}$' THEN
        RAISE EXCEPTION USING ERRCODE = '22P02';
      END IF;
      v_after_workspace := split_part(p_cursor, '/', 1)::uuid;
      v_after_user := split_part(p_cursor, '/', 2)::uuid;
    EXCEPTION WHEN invalid_text_representation THEN
      RAISE EXCEPTION 'cursor-invalid' USING ERRCODE = 'CS400';
    END;
  END IF;
  RETURN QUERY
  SELECT m.workspace_id, m.user_id, u.display_name, m.role
    FROM core.membership m
    JOIN core.workspace w ON w.id = m.workspace_id
    JOIN core.app_user u ON u.id = m.user_id
   WHERE w.organisation_id = p_organisation AND m.ended_at IS NULL
     AND (p_workspace IS NULL OR m.workspace_id = p_workspace)
     AND (v_after_workspace IS NULL OR (m.workspace_id, m.user_id) > (v_after_workspace, v_after_user))
   ORDER BY m.workspace_id, m.user_id
   LIMIT 50;
END $$
"""
ORG_MEMBERSHIPS_COUNTS = """
CREATE FUNCTION core.org_memberships_counts(p_organisation uuid)
  RETURNS TABLE (workspace_id uuid, members integer)
  LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
BEGIN
  IF NOT core.is_org_admin(p_organisation) THEN
    RAISE EXCEPTION 'not-organisation-admin' USING ERRCODE = 'CS403';
  END IF;
  RETURN QUERY
  SELECT w.id, count(m.user_id)::integer
    FROM core.workspace w
    LEFT JOIN core.membership m ON m.workspace_id = w.id AND m.ended_at IS NULL
   WHERE w.organisation_id = p_organisation
   GROUP BY w.id
   ORDER BY w.id;
END $$
"""
FUNCTIONS = {
    "core.org_memberships(uuid, text, uuid)": ORG_MEMBERSHIPS,
    "core.org_memberships_counts(uuid)": ORG_MEMBERSHIPS_COUNTS,
}


def upgrade() -> None:
    for signature, body in FUNCTIONS.items():
        op.execute(body)
        for statement in hand_to_definer(signature, ["cs_app"]):
            op.execute(statement)


def downgrade() -> None:
    for signature in reversed(list(FUNCTIONS)):
        op.execute(f"DROP FUNCTION {signature}")


# An organisation's current memberships, 50 to a page, and every workspace's member count in one call.
