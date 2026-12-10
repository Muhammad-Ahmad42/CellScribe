from alembic import op

from cellscribe.core.db.definer import hand_to_definer
from cellscribe.core.db.history import earlier_function

revision = "p3_16"
down_revision = "p3_15"
branch_labels = None
depends_on = None

DEACTIVATED_SIGNATURE = "core.is_deactivated(uuid, uuid)"
IS_DEACTIVATED = """
CREATE FUNCTION core.is_deactivated(p_organisation uuid, p_user uuid) RETURNS boolean
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$ SELECT EXISTS (SELECT 1 FROM core.deactivation d
       WHERE d.organisation_id = p_organisation AND d.user_id = p_user AND d.reactivated_at IS NULL) $$
"""
IS_MEMBER = """
CREATE OR REPLACE FUNCTION core.is_member(p_workspace uuid) RETURNS boolean
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$ SELECT EXISTS (SELECT 1 FROM core.membership m JOIN core.workspace w ON w.id = m.workspace_id
       WHERE m.workspace_id = p_workspace AND m.user_id = core.current_user_id()
         AND m.ended_at IS NULL AND NOT core.is_deactivated(w.organisation_id, m.user_id)) $$
"""
IS_WORKSPACE_ADMIN = """
CREATE OR REPLACE FUNCTION core.is_workspace_admin(p_workspace uuid) RETURNS boolean
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$ SELECT EXISTS (SELECT 1 FROM core.membership m JOIN core.workspace w ON w.id = m.workspace_id
       WHERE m.workspace_id = p_workspace AND m.user_id = core.current_user_id()
         AND m.role = 'workspace_admin' AND m.ended_at IS NULL
         AND NOT core.is_deactivated(w.organisation_id, m.user_id)) $$
"""
IS_ORG_ADMIN = """
CREATE OR REPLACE FUNCTION core.is_org_admin(p_organisation uuid) RETURNS boolean
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$ SELECT EXISTS (SELECT 1 FROM core.org_admin a
       WHERE a.organisation_id = p_organisation AND a.user_id = core.current_user_id())
         AND NOT core.is_deactivated(p_organisation, core.current_user_id()) $$
"""
IS_IN_ORGANISATION = """
CREATE OR REPLACE FUNCTION core.is_in_organisation(p_organisation uuid) RETURNS boolean
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$ SELECT (core.is_org_admin(p_organisation) OR EXISTS (
       SELECT 1 FROM core.membership m JOIN core.workspace w ON w.id = m.workspace_id
        WHERE w.organisation_id = p_organisation AND m.user_id = core.current_user_id()
          AND m.ended_at IS NULL))
       AND NOT core.is_deactivated(p_organisation, core.current_user_id()) $$
"""
SHARES_ORG_WITH = """
CREATE OR REPLACE FUNCTION core.shares_org_with(p_user uuid) RETURNS boolean
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, core, pg_temp
AS $$ SELECT EXISTS (
       SELECT 1 FROM core.org_admin a
        WHERE a.user_id = core.current_user_id()
          AND NOT core.is_deactivated(a.organisation_id, a.user_id)
          AND (EXISTS (SELECT 1 FROM core.org_admin b
                        WHERE b.organisation_id = a.organisation_id AND b.user_id = p_user)
               OR EXISTS (SELECT 1 FROM core.membership m JOIN core.workspace w ON w.id = m.workspace_id
                           WHERE w.organisation_id = a.organisation_id AND m.user_id = p_user
                             AND m.ended_at IS NULL)
               OR EXISTS (SELECT 1 FROM core.deactivation d
                           WHERE d.organisation_id = a.organisation_id AND d.user_id = p_user))) $$
"""
REPLACED = {
    "IS_MEMBER": ("mvp1_04", IS_MEMBER),
    "IS_ORG_ADMIN": ("mvp1_04", IS_ORG_ADMIN),
    "IS_IN_ORGANISATION": ("mvp1_04", IS_IN_ORGANISATION),
    "SHARES_ORG_WITH": ("mvp1_04", SHARES_ORG_WITH),
    "IS_WORKSPACE_ADMIN": ("p3_07", IS_WORKSPACE_ADMIN),
}


def upgrade() -> None:
    op.execute(IS_DEACTIVATED)
    for statement in hand_to_definer(DEACTIVATED_SIGNATURE, []):
        op.execute(statement)
    for _, body in REPLACED.values():
        op.execute(body)


def downgrade() -> None:
    for constant, (earlier, _) in REPLACED.items():
        op.execute(earlier_function(earlier, constant))
    op.execute(f"DROP FUNCTION {DEACTIVATED_SIGNATURE}")


# A person with an open deactivation mark in an organisation passes no membership or admin check there.
