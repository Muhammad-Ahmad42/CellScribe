from alembic import op

from cellscribe.core.db.definer import hand_to_definer

revision = "mvp1_04"
down_revision = "mvp1_03"
branch_labels = None
depends_on = None

IS_MEMBER = """
CREATE FUNCTION core.is_member(p_workspace uuid) RETURNS boolean
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$ SELECT EXISTS (SELECT 1 FROM core.membership m
       WHERE m.workspace_id = p_workspace AND m.user_id = core.current_user_id()
         AND m.ended_at IS NULL) $$
"""
IS_ORG_ADMIN = """
CREATE FUNCTION core.is_org_admin(p_organisation uuid) RETURNS boolean
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$ SELECT EXISTS (SELECT 1 FROM core.org_admin a
       WHERE a.organisation_id = p_organisation AND a.user_id = core.current_user_id()) $$
"""
IS_IN_ORGANISATION = """
CREATE FUNCTION core.is_in_organisation(p_organisation uuid) RETURNS boolean
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$ SELECT core.is_org_admin(p_organisation) OR EXISTS (
       SELECT 1 FROM core.membership m JOIN core.workspace w ON w.id = m.workspace_id
        WHERE w.organisation_id = p_organisation AND m.user_id = core.current_user_id()
          AND m.ended_at IS NULL) $$
"""
SHARES_ORG_WITH = """
CREATE FUNCTION core.shares_org_with(p_user uuid) RETURNS boolean
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$ SELECT EXISTS (
       SELECT 1 FROM core.org_admin a
        WHERE a.user_id = core.current_user_id()
          AND (EXISTS (SELECT 1 FROM core.org_admin b
                        WHERE b.organisation_id = a.organisation_id AND b.user_id = p_user)
               OR EXISTS (SELECT 1 FROM core.membership m JOIN core.workspace w ON w.id = m.workspace_id
                           WHERE w.organisation_id = a.organisation_id AND m.user_id = p_user
                             AND m.ended_at IS NULL))) $$
"""
HELPERS = {
    "core.is_member(uuid)": IS_MEMBER,
    "core.is_org_admin(uuid)": IS_ORG_ADMIN,
    "core.is_in_organisation(uuid)": IS_IN_ORGANISATION,
    "core.shares_org_with(uuid)": SHARES_ORG_WITH,
}
POLICIES = [
    "CREATE POLICY workspace_read ON core.workspace FOR SELECT TO cs_app "
    "USING (core.is_member(id) OR core.is_org_admin(organisation_id))",
    "CREATE POLICY organisation_read ON core.organisation FOR SELECT TO cs_app "
    "USING (core.is_in_organisation(id))",
    "CREATE POLICY user_read ON core.app_user FOR SELECT TO cs_app "
    "USING (id = core.current_user_id() OR core.shares_org_with(id))",
    "CREATE POLICY org_admin_read ON core.org_admin FOR SELECT TO cs_app "
    "USING (user_id = core.current_user_id() OR core.is_org_admin(organisation_id))",
    "GRANT SELECT ON core.organisation, core.workspace, core.app_user, core.org_admin TO cs_app",
]
DROP_POLICIES = [
    "REVOKE SELECT ON core.organisation, core.workspace, core.app_user, core.org_admin FROM cs_app",
    "DROP POLICY org_admin_read ON core.org_admin",
    "DROP POLICY user_read ON core.app_user",
    "DROP POLICY organisation_read ON core.organisation",
    "DROP POLICY workspace_read ON core.workspace",
]


def upgrade() -> None:
    for signature, body in HELPERS.items():
        op.execute(body)
        for statement in hand_to_definer(signature, ["cs_app"]):
            op.execute(statement)
    for statement in POLICIES:
        op.execute(statement)


def downgrade() -> None:
    for statement in DROP_POLICIES:
        op.execute(statement)
    for signature in reversed(list(HELPERS)):
        op.execute(f"DROP FUNCTION {signature}")


# MVP-1: the STABLE definer helpers the policies call, and the root and organisation read policies.
