import re
from collections.abc import Sequence

APP_ROLE = "cs_app"
SUPPORT_ROLE = "cs_support"
TABLE_PRIVILEGES = frozenset({"SELECT", "INSERT", "UPDATE", "DELETE"})
DEFAULT_PRIVILEGES = ("SELECT", "INSERT", "UPDATE", "DELETE")

_QUALIFIED_NAME = re.compile(r"^[a-z_][a-z0-9_]*\.[a-z_][a-z0-9_]*$")


def _checked_table(table: str) -> str:
    if not _QUALIFIED_NAME.fullmatch(table):
        raise ValueError(f"expected schema.table in lower case, got {table!r}")
    return table


def force_row_security(table: str) -> list[str]:
    name = _checked_table(table)
    return [
        f"ALTER TABLE {name} ENABLE ROW LEVEL SECURITY",
        f"ALTER TABLE {name} FORCE ROW LEVEL SECURITY",
    ]


def _grants(name: str, privileges: Sequence[str]) -> list[str]:
    unknown = set(privileges) - TABLE_PRIVILEGES
    if unknown:
        raise ValueError(f"unknown table privileges: {sorted(unknown)}")
    if not privileges:
        return []
    return [f"GRANT {', '.join(privileges)} ON {name} TO {APP_ROLE}"]


def _support_read(name: str) -> list[str]:
    return [
        f"CREATE POLICY support_read ON {name} FOR SELECT TO {SUPPORT_ROLE} "
        "USING (workspace_id = core.current_workspace() AND core.support_active(workspace_id))",
        f"GRANT SELECT ON {name} TO {SUPPORT_ROLE}",
    ]


def secure_tenant_table(
    table: str,
    *,
    privileges: Sequence[str] = DEFAULT_PRIVILEGES,
    support_read: bool = True,
) -> list[str]:
    name = _checked_table(table)
    statements = force_row_security(name)
    statements.append(
        f"CREATE POLICY tenant_isolation ON {name} TO {APP_ROLE} "
        "USING (workspace_id = core.current_workspace()) "
        "WITH CHECK (workspace_id = core.current_workspace())"
    )
    statements.extend(_grants(name, privileges))
    if support_read:
        statements.extend(_support_read(name))
    return statements


# Builds the forced row-level security, tenant policy and grants that every table with workspace_id gets.
