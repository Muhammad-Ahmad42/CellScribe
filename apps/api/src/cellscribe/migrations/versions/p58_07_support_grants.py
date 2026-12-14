from alembic import op

from cellscribe.core.db.definer import hand_to_definer
from cellscribe.core.db.history import earlier_function, edited_function

revision = "p58_07"
down_revision = "p58_06"
branch_labels = None
depends_on = None

GUARD = """
  SELECT * INTO v_grant FROM core.support_grant g WHERE g.id = p_id FOR UPDATE;
  IF NOT FOUND OR v_grant.workspace_id IS DISTINCT FROM core.current_workspace()
     OR NOT core.is_workspace_admin(v_grant.workspace_id) THEN
    RAISE EXCEPTION 'not-workspace-admin' USING ERRCODE = 'CS403';
  END IF;
  IF v_grant.revoked_at IS NOT NULL OR v_grant.ends_at <= now() THEN
    RAISE EXCEPTION 'support-grant-ended' USING ERRCODE = 'CS409';
  END IF;
  IF v_grant.version <> p_version THEN
    RETURN NULL;
  END IF;"""
AUDIT = """
  v_seq := audit.append_event(v_grant.workspace_id, '{action}', 'support_grant:' || p_id,
             jsonb_build_object('grantee_id', v_grant.grantee_id, 'ends_at', v_grant.ends_at));
  PERFORM audit.append_org_event((SELECT w.organisation_id FROM core.workspace w WHERE w.id =
      v_grant.workspace_id),
            '{action}', 'support_grant:' || p_id, jsonb_build_object('workspace_id', v_grant.workspace_id),
            v_grant.workspace_id, v_seq);"""
HEAD = """
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_grant core.support_grant%ROWTYPE;
  v_seq bigint;
BEGIN"""
EXTEND = (
    """
CREATE FUNCTION core.extend_support_grant(p_id uuid, p_hours integer, p_version integer) RETURNS integer@HEAD@
  IF p_hours IS NULL OR p_hours NOT BETWEEN 1 AND 168 THEN
    RAISE EXCEPTION 'support-grant-window' USING ERRCODE = 'CS400';
  END IF;@GUARD@
  IF v_grant.ends_at + make_interval(hours => p_hours) > now() + interval '7 days' THEN
    RAISE EXCEPTION 'support-grant-window' USING ERRCODE = 'CS400';
  END IF;
  UPDATE core.support_grant SET ends_at = ends_at + make_interval(hours => p_hours), version = version + 1
   WHERE id = p_id RETURNING * INTO v_grant;@AUDIT_FORMAT_ACTION__SUPPORT_EXTENDED__@
  RETURN v_grant.version;
END $$
""".replace("@HEAD@", HEAD)
    .replace("@GUARD@", GUARD)
    .replace("@AUDIT_FORMAT_ACTION__SUPPORT_EXTENDED__@", AUDIT.format(action="support.extended"))
)
END = (
    """
CREATE FUNCTION core.end_support_grant(p_id uuid, p_version integer) RETURNS integer@HEAD@@GUARD@
  UPDATE core.support_grant SET revoked_at = now(), revoked_by = core.current_user_id(), version = version + 1
   WHERE id = p_id RETURNING * INTO v_grant;@AUDIT_FORMAT_ACTION__SUPPORT_ENDED__@
  RETURN v_grant.version;
END $$
""".replace("@HEAD@", HEAD)
    .replace("@GUARD@", GUARD)
    .replace("@AUDIT_FORMAT_ACTION__SUPPORT_ENDED__@", AUDIT.format(action="support.ended"))
)
PAGE = """
CREATE FUNCTION core.support_grants_page(p_cursor uuid, p_limit integer)
  RETURNS TABLE (id uuid, grantee_id uuid, grantee_name text, granted_by uuid, granted_by_name text, reason
      text,
                 starts_at timestamptz, ends_at timestamptz, revoked_at timestamptz, last_used_at timestamptz,
                 version integer)
  LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_at timestamptz := (SELECT c.created_at FROM core.support_grant c WHERE c.id = p_cursor);
BEGIN
  IF NOT core.is_workspace_admin(core.current_workspace()) THEN
    RAISE EXCEPTION 'not-workspace-admin' USING ERRCODE = 'CS403';
  END IF;
  RETURN QUERY
  SELECT g.id, g.grantee_id, a.display_name, g.granted_by, b.display_name, g.reason, g.starts_at, g.ends_at,
         g.revoked_at, g.last_used_at, g.version
    FROM core.support_grant g
    JOIN core.app_user a ON a.id = g.grantee_id JOIN core.app_user b ON b.id = g.granted_by
   WHERE g.workspace_id = core.current_workspace() AND (p_cursor IS NULL OR (g.created_at, g.id) < (v_at,
       p_cursor))
   ORDER BY g.created_at DESC, g.id DESC LIMIT least(greatest(coalesce(p_limit, 50), 1), 200);
END $$
"""
MINE = """
CREATE FUNCTION core.my_support_grants()
  RETURNS TABLE (id uuid, workspace_id uuid, workspace_name text, starts_at timestamptz, ends_at timestamptz,
                 revoked_at timestamptz, last_used_at timestamptz)
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
  SELECT g.id, g.workspace_id, w.name, g.starts_at, g.ends_at, g.revoked_at, g.last_used_at
    FROM core.support_grant g JOIN core.workspace w ON w.id = g.workspace_id
   WHERE g.grantee_id = core.current_user_id() ORDER BY g.created_at DESC, g.id DESC LIMIT 200
$$
"""
FUNCTIONS = {
    "core.extend_support_grant(uuid, integer, integer)": (EXTEND, ["cs_app"]),
    "core.end_support_grant(uuid, integer)": (END, ["cs_app"]),
    "core.support_grants_page(uuid, integer)": (PAGE, ["cs_app"]),
    "core.my_support_grants()": (MINE, ["cs_app"]),
}


def upgrade() -> None:
    op.execute(
        "ALTER TABLE core.support_grant ADD COLUMN version integer NOT NULL DEFAULT 1, "
        "ADD CONSTRAINT support_grant_reason CHECK (length(reason) BETWEEN 10 AND 500)"
    )
    op.execute(edited_function("p3_07", "GRANT_SUPPORT", "NOT BETWEEN 1 AND 500", "NOT BETWEEN 10 AND 500"))
    for signature, (body, roles) in FUNCTIONS.items():
        op.execute(body)
        for statement in hand_to_definer(signature, roles):
            op.execute(statement)


def downgrade() -> None:
    for signature in reversed(list(FUNCTIONS)):
        op.execute(f"DROP FUNCTION {signature}")
    op.execute(earlier_function("p3_07", "GRANT_SUPPORT"))
    op.execute("ALTER TABLE core.support_grant DROP CONSTRAINT support_grant_reason, DROP COLUMN version")


# Batch 5.8: support grants with a version, a 10-character reason, extend and end by definer, and their pages.
