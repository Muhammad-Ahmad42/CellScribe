import re
from collections.abc import Mapping, Sequence

_TABLE = re.compile(r"^audit\.([a-z_][a-z0-9_]*)$")
_ANY_TABLE = re.compile(r"^([a-z_][a-z0-9_]*)\.([a-z_][a-z0-9_]*)$")
_COLUMN = re.compile(r"^([a-z_][a-z0-9_]*)?$")
_KEY = re.compile(r"^[a-z_][a-z0-9_]*$")

ROW_AUDITED: Mapping[str, tuple[str, ...]] = {
    "intake.sender_allowlist": ("id",),
    "intake.file_rule": ("media_type",),
    "intake.mailbox": ("id",),
    "intake.source": ("id",),
    "agent.setting": ("workspace_id",),
    "agent.release_rule": ("email_type",),
    "delivery.recipient_list": ("id",),
    "delivery.recipient_list_member": ("list_id",),
    "delivery.recipient_list_change": ("id",),
    "delivery.branding": ("workspace_id",),
    "delivery.schedule": ("id",),
    "delivery.alert_rule": ("id",),
    "workflow.approval": ("id",),
    "workflow.approver_group": ("id",),
    "workflow.approver_group_member": ("group_id", "user_id"),
    "workflow.approver_assignment": ("id",),
    "workflow.complaint_rota": ("user_id",),
}
LATER_ROW_AUDITED: Mapping[str, tuple[str, ...]] = {
    "intake.file_rule_set": ("workspace_id",),
    "workflow.approver_setting": ("workspace_id",),
}
NAMED_AUDITED = frozenset({"delivery.branding"})
ALL_ROW_AUDITED: Mapping[str, tuple[str, ...]] = {
    table: keys for table, keys in {**ROW_AUDITED, **LATER_ROW_AUDITED}.items() if table not in NAMED_AUDITED
}


def append_only(table: str, scope_column: str) -> list[str]:
    found = _TABLE.fullmatch(table)
    if found is None or not _COLUMN.fullmatch(scope_column):
        raise ValueError(f"expected an audit table and a scope column, got {table!r}, {scope_column!r}")
    name = found.group(1)
    return [
        f"CREATE TRIGGER {name}_chain BEFORE INSERT ON {table} "
        f"FOR EACH ROW EXECUTE FUNCTION audit.chain('{scope_column}')",
        f"CREATE TRIGGER {name}_no_change BEFORE UPDATE OR DELETE ON {table} "
        "FOR EACH ROW EXECUTE FUNCTION audit.refuse_change()",
        f"CREATE TRIGGER {name}_no_truncate BEFORE TRUNCATE ON {table} "
        "FOR EACH STATEMENT EXECUTE FUNCTION audit.refuse_change()",
        f"REVOKE UPDATE, DELETE, TRUNCATE ON {table} FROM cs_owner",
        f"GRANT SELECT, INSERT ON {table} TO cs_definer",
    ]


def refuse_if_rows(tables: Sequence[str]) -> list[str]:
    checks = []
    for table in tables:
        if _TABLE.fullmatch(table) is None:
            raise ValueError(f"expected an audit table, got {table!r}")
        checks.append(
            f"IF EXISTS (TABLE {table} LIMIT 1) THEN RAISE EXCEPTION 'audit-chain-not-empty: {table}' "
            "USING ERRCODE = '55000'; END IF;"
        )
    return ["SET ROLE cs_definer", "DO $$ BEGIN " + " ".join(checks) + " END $$", "SET ROLE cs_owner"]


def row_audit(table: str, keys: Sequence[str]) -> list[str]:
    found = _ANY_TABLE.fullmatch(table)
    if found is None or not keys or not all(_KEY.fullmatch(key) for key in keys):
        raise ValueError(f"expected schema.table and key columns, got {table!r}, {keys!r}")
    return [
        f"CREATE TRIGGER {found.group(2)}_row_audit AFTER INSERT OR UPDATE OR DELETE ON {table} "
        f"FOR EACH ROW EXECUTE FUNCTION audit.row_change('{','.join(keys)}')"
    ]


def drop_row_audit(table: str) -> str:
    found = _ANY_TABLE.fullmatch(table)
    if found is None:
        raise ValueError(f"expected schema.table, got {table!r}")
    return f"DROP TRIGGER {found.group(2)}_row_audit ON {table}"


# Audit statements: the chain triggers, the guard against dropping chain rows, and the row-change triggers.
