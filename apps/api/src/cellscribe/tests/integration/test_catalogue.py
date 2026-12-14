import pytest

from cellscribe.tests.integration.harness import Admin, Database
from cellscribe.tests.integration.samples import OUR_SCHEMAS, tenant_tables

pytestmark = pytest.mark.integration

ROOT_TABLES = (
    "core.organisation",
    "core.workspace",
    "core.app_user",
    "core.org_admin",
    "core.deactivation",
    "audit.org_event",
    "audit.platform_event",
    "audit.chain_head",
    "audit.verified_position",
)
INTERNAL_FUNCTIONS = (
    "audit.append_event",
    "audit.append_org_event",
    "audit.append_platform_event",
    "audit.chain",
    "core.apply_membership",
    "core.insert_job",
    "core.held_workspaces",
    "core.active_elsewhere",
    "core.is_workspace_admin",
    "audit.check_link",
    "audit.row_change",
    "core.is_deactivated",
    "core.end_org_memberships",
    "core.can_manage_invitation",
    "core.audit_invitation",
    "core.open_invitation",
    "core.new_invitation_token",
    "core.open_jobs",
    "audit.session_actor",
    "audit.walk_event_chain",
    "audit.walk_org_chain",
    "audit.chain_scope",
    "audit.row_hash",
)
OWN_POLICY_TABLES = ("core.job", "core.membership")
LOGINS = ("cs_app", "cs_support", "cs_scheduler", "cs_operator", "cs_migrator")
AUDIT_WRITERS = {
    ("cs_app", "event", "INSERT"),
    ("cs_app", "org_event", "INSERT"),
    *(
        (role, table, "INSERT")
        for role in ("cs_owner", "cs_definer")
        for table in ("event", "org_event", "platform_event")
    ),
    *(
        (role, table, verb)
        for role in ("cs_owner", "cs_definer")
        for table in ("chain_head", "verified_position")
        for verb in ("INSERT", "UPDATE")
    ),
}
OWNER_OWNED_DEFINERS = {"core.create_partitions", "core.drop_expired_partitions"}
SCHEMAS = list(OUR_SCHEMAS)


def _rows(admin: Admin, query: str) -> list[tuple[object, ...]]:
    return admin.execute(query.replace("%%SCHEMAS%%", "%s"), (SCHEMAS,)).fetchall()


def test_tenant_and_root_tables_force_row_level_security(database: Database) -> None:
    with database.admin() as admin:
        tables = [*tenant_tables(admin), *ROOT_TABLES]
        flags = {
            table: admin.execute(
                "SELECT relrowsecurity AND relforcerowsecurity FROM pg_class WHERE oid = %s::regclass",
                (table,),
            ).fetchone()
            for table in tables
        }
    assert [table for table, flag in flags.items() if not (flag and flag[0])] == []


def test_every_tenant_table_has_the_tenant_policy(database: Database) -> None:
    with database.admin() as admin:
        tables = tenant_tables(admin)
        missing = [
            table
            for table in tables
            if admin.execute(
                "SELECT 1 FROM pg_policy WHERE polrelid = %s::regclass AND polname = 'tenant_isolation' "
                "AND polroles = ARRAY['cs_app'::regrole::oid]",
                (table,),
            ).fetchone()
            is None
        ]
    assert len(tables) >= 65
    assert missing == sorted(OWN_POLICY_TABLES)


def test_only_the_intended_roles_may_write_the_audit_tables(database: Database) -> None:
    query = """
        SELECT r.rolname, c.relname, p.privilege FROM pg_roles r
          CROSS JOIN pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
          CROSS JOIN unnest(ARRAY['INSERT', 'UPDATE', 'DELETE', 'TRUNCATE']) AS p(privilege)
         WHERE n.nspname = 'audit' AND c.relkind IN ('r', 'p') AND NOT r.rolsuper
           AND r.rolname NOT LIKE 'pg\\_%%' AND has_table_privilege(r.oid, c.oid, p.privilege)"""
    with database.admin() as admin:
        found = {(str(role), str(table), str(privilege)) for role, table, privilege in admin.execute(query)}
    assert found == AUDIT_WRITERS


def test_internal_functions_are_closed_to_every_login(database: Database) -> None:
    query = """
        SELECT n.nspname || '.' || p.proname, l FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace,
               unnest(%s::text[]) l
         WHERE n.nspname || '.' || p.proname = ANY(%s) AND has_function_privilege(l, p.oid, 'EXECUTE')"""
    with database.admin() as admin:
        assert admin.execute(query, (list(LOGINS), list(INTERNAL_FUNCTIONS))).fetchall() == []


def test_every_policy_names_a_role(database: Database) -> None:
    query = """
        SELECT c.relname, p.polname FROM pg_policy p
          JOIN pg_class c ON c.oid = p.polrelid JOIN pg_namespace n ON n.oid = c.relnamespace
         WHERE n.nspname = ANY(%%SCHEMAS%%) AND 0 = ANY(p.polroles)"""
    with database.admin() as admin:
        assert _rows(admin, query) == []


def test_no_partition_is_granted_to_the_application(database: Database) -> None:
    query = """
        SELECT c.oid::regclass::text FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
         WHERE n.nspname = ANY(%%SCHEMAS%%) AND c.relispartition
           AND (has_table_privilege('cs_app', c.oid, 'SELECT, INSERT, UPDATE, DELETE')
                OR has_table_privilege('cs_support', c.oid, 'SELECT'))"""
    with database.admin() as admin:
        assert _rows(admin, query) == []


def test_definer_functions_pin_search_path_and_belong_to_cs_definer(database: Database) -> None:
    query = """
        SELECT n.nspname || '.' || p.proname, pg_get_userbyid(p.proowner), p.proconfig
          FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
         WHERE n.nspname = ANY(%%SCHEMAS%%) AND p.prosecdef"""
    with database.admin() as admin:
        definers = _rows(admin, query)
    assert len(definers) >= 45
    for name, owner, config in definers:
        settings = list(config) if isinstance(config, list) else []
        assert "search_path=pg_catalog, core, pg_temp" in settings, name
        expected = "cs_owner" if name in OWNER_OWNED_DEFINERS else "cs_definer"
        assert owner == expected, name


def test_no_function_is_executable_by_public(database: Database) -> None:
    query = """
        SELECT n.nspname || '.' || p.proname FROM pg_proc p
          JOIN pg_namespace n ON n.oid = p.pronamespace,
          LATERAL aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
         WHERE n.nspname = ANY(%%SCHEMAS%%) AND a.grantee = 0 AND a.privilege_type = 'EXECUTE'"""
    with database.admin() as admin:
        assert _rows(admin, query) == []


def test_every_view_is_security_invoker(database: Database) -> None:
    query = """
        SELECT c.oid::regclass::text FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
         WHERE n.nspname = ANY(%%SCHEMAS%%) AND c.relkind = 'v'
           AND NOT coalesce('security_invoker=true' = ANY(c.reloptions), false)"""
    with database.admin() as admin:
        assert _rows(admin, query) == []


# Catalogue checks of 07 §4: forced row-level security, role-scoped policies, definer functions, no PUBLIC.
