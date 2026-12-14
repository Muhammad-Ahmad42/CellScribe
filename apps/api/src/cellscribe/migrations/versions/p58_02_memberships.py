from alembic import op

from cellscribe.core.db.definer import hand_to_definer
from cellscribe.core.db.history import earlier_function, earlier_module, edited_function

revision = "p58_02"
down_revision = "p58_01"
branch_labels = None
depends_on = None

LIST = "core.org_memberships(uuid, text, uuid)"
COUNTS = "core.org_memberships_counts(uuid)"
FIND = "core.find_membership(uuid, uuid)"
OLD_KINDS = (
    "'approval_requested', 'alert', 'report_sent', 'analysis_finished', 'quarantine_held', 'service_alert', "
    "'reply_send_failed', 'report_not_built', 'hand_over', 'audit_chain_broken'"
)
GUARD = """
  IF NOT core.is_org_admin(p_organisation) THEN
    RAISE EXCEPTION 'not-organisation-admin' USING ERRCODE = 'CS403';
  END IF;"""
ORG_MEMBERSHIPS = """
CREATE FUNCTION core.org_memberships(p_organisation uuid, p_cursor text, p_workspace uuid DEFAULT NULL)
  RETURNS TABLE (id uuid, workspace_id uuid, user_id uuid, display_name text, email text, role text,
                 version integer)
  LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_name text;
  v_after uuid;
BEGIN@GUARD@
  IF p_cursor IS NOT NULL THEN
    IF p_cursor !~ '^[0-9a-f-]{36}$' THEN
      RAISE EXCEPTION 'cursor-invalid' USING ERRCODE = 'CS400';
    END IF;
    v_after := p_cursor::uuid;
    SELECT lower(u.display_name) INTO v_name FROM core.membership m JOIN core.app_user u ON u.id = m.user_id
     WHERE m.id = v_after;
  END IF;
  RETURN QUERY
  SELECT m.id, m.workspace_id, m.user_id, u.display_name, u.email, m.role, m.version
    FROM core.membership m
    JOIN core.workspace w ON w.id = m.workspace_id
    JOIN core.app_user u ON u.id = m.user_id
   WHERE w.organisation_id = p_organisation AND m.ended_at IS NULL
     AND (p_workspace IS NULL OR m.workspace_id = p_workspace)
     AND (v_after IS NULL OR (lower(u.display_name), m.id) > (v_name, v_after))
   ORDER BY lower(u.display_name), m.id
   LIMIT 50;
END $$
""".replace("@GUARD@", GUARD)
COUNTS_BODY = """
CREATE FUNCTION core.org_memberships_counts(p_organisation uuid)
  RETURNS TABLE (workspace_id uuid, members integer, admins integer)
  LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
BEGIN@GUARD@
  RETURN QUERY
  SELECT w.id, (count(m.user_id))::integer, (count(m.user_id) FILTER (WHERE m.role =
      'workspace_admin'))::integer
    FROM core.workspace w
    LEFT JOIN core.membership m ON m.workspace_id = w.id AND m.ended_at IS NULL
   WHERE w.organisation_id = p_organisation
   GROUP BY w.id
   ORDER BY w.id;
END $$
""".replace("@GUARD@", GUARD)
FIND_MEMBERSHIP = """
CREATE FUNCTION core.find_membership(p_organisation uuid, p_id uuid)
  RETURNS TABLE (id uuid, workspace_id uuid, user_id uuid, role text, version integer, ended_at timestamptz)
  LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
BEGIN@GUARD@
  RETURN QUERY
  SELECT m.id, m.workspace_id, m.user_id, m.role, m.version, m.ended_at
    FROM core.membership m JOIN core.workspace w ON w.id = m.workspace_id
   WHERE m.id = p_id AND w.organisation_id = p_organisation;
END $$
""".replace("@GUARD@", GUARD)
ASSIGN_ADMIN = """
CREATE OR REPLACE FUNCTION core.assign_workspace_admin(p_workspace uuid, p_user uuid) RETURNS boolean
  LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$
DECLARE
  v_changed boolean := core.apply_membership(p_workspace, p_user, 'workspace_admin',
      'membership.admin_assigned');
BEGIN
  IF v_changed AND p_user = core.current_user_id() THEN
    PERFORM core.insert_job(p_workspace, p_workspace::text, 'notify',
                            jsonb_build_object('kind', 'admin_assigned', 'user_id', p_user),
                            'notify:admin_assigned:' || p_user || ':' || (SELECT m.version FROM
                                core.membership m
                              WHERE m.workspace_id = p_workspace AND m.user_id = p_user), now());
  END IF;
  RETURN v_changed;
END $$
"""
OUTBOX_OLD = "  END IF;\n  RETURN v_changed;"
OUTBOX_NEW = (
    "    INSERT INTO core.event_outbox (workspace_id, user_id, type, resource_type, resource_id, version)\n"
    "    SELECT m.workspace_id, core.current_user_id(), 'membership.changed', 'membership', m.id::text,\n"
    "           m.version\n"
    "      FROM core.membership m WHERE m.workspace_id = p_workspace AND m.user_id = p_user;\n"
    "  END IF;\n  RETURN v_changed;"
)
KINDS = "ALTER TABLE delivery.notification ADD CONSTRAINT notification_kind CHECK (kind IN ({}))"


def upgrade() -> None:
    op.execute(
        "ALTER TABLE core.membership ADD COLUMN id uuid NOT NULL DEFAULT uuidv7(), "
        "ADD CONSTRAINT membership_id UNIQUE (id)"
    )
    op.execute("GRANT INSERT ON core.event_outbox TO cs_definer")
    op.execute("GRANT SELECT ON workflow.approver_assignment, workflow.approver_group_member TO cs_definer")
    for signature in (LIST, COUNTS):
        op.execute(f"DROP FUNCTION {signature}")
    for signature, body in ((LIST, ORG_MEMBERSHIPS), (COUNTS, COUNTS_BODY), (FIND, FIND_MEMBERSHIP)):
        op.execute(body)
        for statement in hand_to_definer(signature, ["cs_app"]):
            op.execute(statement)
    op.execute(edited_function("p3_18", "APPLY_MEMBERSHIP", OUTBOX_OLD, OUTBOX_NEW))
    op.execute(ASSIGN_ADMIN)
    op.execute("ALTER TABLE delivery.notification DROP CONSTRAINT notification_kind")
    op.execute(KINDS.format(OLD_KINDS + ", 'admin_assigned'"))


def downgrade() -> None:
    op.execute("ALTER TABLE delivery.notification DROP CONSTRAINT notification_kind")
    op.execute(KINDS.format(OLD_KINDS))
    op.execute(earlier_function("p3_12", "ASSIGN_WORKSPACE_ADMIN"))
    op.execute(earlier_function("p3_18", "APPLY_MEMBERSHIP"))
    op.execute(f"DROP FUNCTION {FIND}")
    for signature in (COUNTS, LIST):
        op.execute(f"DROP FUNCTION {signature}")
    module = earlier_module("p3_09")
    for signature, body in ((LIST, module.ORG_MEMBERSHIPS), (COUNTS, module.ORG_MEMBERSHIPS_COUNTS)):
        op.execute(body)
        for statement in hand_to_definer(signature, ["cs_app"]):
            op.execute(statement)
    op.execute(
        "REVOKE SELECT ON workflow.approver_assignment, workflow.approver_group_member FROM cs_definer"
    )
    op.execute("REVOKE INSERT ON core.event_outbox FROM cs_definer")
    op.execute("ALTER TABLE core.membership DROP COLUMN id")


# Batch 5.8: membership IDs, the organisation's membership pages with their counts, and the change event.
