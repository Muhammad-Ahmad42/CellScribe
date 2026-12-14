import re
import secrets
from collections.abc import Callable, Mapping
from dataclasses import dataclass
from datetime import UTC, date, datetime, timedelta
from uuid import UUID, uuid4

import psycopg
from psycopg import sql

OUR_SCHEMAS = (
    "core",
    "audit",
    "intake",
    "net",
    "kpi",
    "analysis",
    "ai",
    "workflow",
    "delivery",
    "field",
    "commercial",
    "agent",
)
_SAMPLE_USER = "019a0000-0000-7000-8000-000000000001"
_SAMPLE_SUBJECT = "019a0000-0000-7000-8000-000000000002"
_SAMPLE_SHA256 = "\\x" + "ab" * 32
SAMPLE_OVERRIDES: Mapping[str, Mapping[str, str]] = {
    "core.feature_flag": {"scope": "workspace"},
    "workflow.approval": {
        "status": "decided",
        "decision": "rejected",
        "decided_by": _SAMPLE_USER,
        "decided_at": "2026-12-09T08:00:00+00:00",
    },
    "workflow.approver_assignment": {"user_id": _SAMPLE_USER},
    "intake.file": {"sha256": _SAMPLE_SHA256},
    "net.topology_import": {"sha256": _SAMPLE_SHA256},
    "intake.attachment": {"sha256": _SAMPLE_SHA256},
    "intake.hold": {"reason_codes": "{sender_not_allowed}"},
    "delivery.schedule": {"formats": "{xlsx}"},
    "delivery.report": {"status": "failed", "failed_at": "2026-12-09T08:00:00+00:00"},
    "ai.facts_packet": {"issue_id": _SAMPLE_SUBJECT, "owner_kind": "issue"},
    "ai.note": {"none_reason": "minor issue", "state": "none"},
    "ai.label": {"cause_code": "capacity_peak"},
    "agent.agent_run": {"state": "waiting"},
    "delivery.outbound_item": {"approval_id": _SAMPLE_SUBJECT},
    "delivery.webhook": {"url": "https://example.com/hook"},
}

_FIRST_LITERAL = re.compile(r"'((?:[^']|'')*)'")
_FIRST_NUMBER = re.compile(r"ANY \(ARRAY\[\(?(\d+)\)?::")
_VECTOR = re.compile(r"^vector\((\d+)\)$")

TENANT_TABLES = """
SELECT n.nspname, c.relname
  FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
  JOIN pg_attribute a ON a.attrelid = c.oid AND a.attname = 'workspace_id' AND NOT a.attisdropped
 WHERE c.relkind IN ('r', 'p') AND NOT c.relispartition AND n.nspname = ANY(%s)
 ORDER BY 1, 2
"""
COLUMNS = """
SELECT a.attname, format_type(a.atttypid, a.atttypmod), a.attnotnull,
       a.atthasdef OR a.attidentity <> '' OR a.attgenerated <> ''
  FROM pg_attribute a
 WHERE a.attrelid = %s::regclass AND a.attnum > 0 AND NOT a.attisdropped
 ORDER BY a.attnum
"""
SINGLE_COLUMN_CHECKS = """
SELECT a.attname, pg_get_constraintdef(k.oid)
  FROM pg_constraint k JOIN pg_attribute a ON a.attrelid = k.conrelid AND a.attnum = k.conkey[1]
 WHERE k.conrelid = %s::regclass AND k.contype = 'c' AND cardinality(k.conkey) = 1
"""


@dataclass(frozen=True)
class Column:
    name: str
    type_name: str
    not_null: bool
    has_default: bool


def tenant_tables(admin: psycopg.Connection[tuple[object, ...]]) -> list[str]:
    rows = admin.execute(TENANT_TABLES, (list(OUR_SCHEMAS),)).fetchall()
    return [f"{schema}.{table}" for schema, table in rows]


def _text(_: str) -> str:
    return f"sample-{secrets.token_hex(6)}"


def _later(_: str) -> str:
    return (datetime.now(UTC) + timedelta(hours=1)).isoformat()


def _vector(type_name: str) -> str:
    found = _VECTOR.fullmatch(type_name)
    size = int(found.group(1)) if found else 1
    return "[" + ",".join("0" for _ in range(size)) + "]"


_BY_TYPE: Mapping[str, Callable[[str], str]] = {
    "uuid": lambda _: str(uuid4()),
    "text": _text,
    "character varying": _text,
    "citext": _text,
    "boolean": lambda _: "false",
    "smallint": lambda _: "1",
    "integer": lambda _: "1",
    "bigint": lambda _: "1",
    "numeric": lambda _: "1",
    "real": lambda _: "1",
    "double precision": lambda _: "1",
    "jsonb": lambda _: "{}",
    "json": lambda _: "{}",
    "timestamp with time zone": _later,
    "timestamp without time zone": _later,
    "date": lambda _: date.today().isoformat(),
    "time without time zone": lambda _: "00:00",
    "bytea": lambda _: "\\x" + secrets.token_hex(16),
    "inet": lambda _: "127.0.0.1",
    "interval": lambda _: "1 hour",
    "xid8": lambda _: "1",
    "vector": _vector,
}


def _value(column: Column, literals: Mapping[str, str]) -> str:
    if column.name in literals:
        return literals[column.name]
    if column.type_name.endswith("[]"):
        return "{}"
    base = re.sub(r"\(.*\)$", "", column.type_name)
    maker = _BY_TYPE.get(base)
    if maker is None:
        raise LookupError(f"no sample value for {column.name} of type {column.type_name}")
    return maker(column.type_name)


def _literals(admin: psycopg.Connection[tuple[object, ...]], table: str) -> dict[str, str]:
    found: dict[str, str] = {}
    for column, definition in admin.execute(SINGLE_COLUMN_CHECKS, (table,)).fetchall():
        text = str(definition)
        literal = _FIRST_LITERAL.search(text)
        number = _FIRST_NUMBER.search(text)
        if number is not None:
            found[str(column)] = number.group(1)
        elif literal is not None and "ANY (ARRAY[" in text:
            found[str(column)] = literal.group(1).replace("''", "'")
    return found


@dataclass(frozen=True)
class Row:
    table: str
    values: dict[str, str]

    def insert_sql(self, admin: psycopg.Connection[tuple[object, ...]]) -> str:
        schema, name = self.table.split(".")
        statement = sql.SQL("INSERT INTO {} ({}) VALUES ({})").format(
            sql.Identifier(schema, name),
            sql.SQL(", ").join(sql.Identifier(column) for column in self.values),
            sql.SQL(", ").join(sql.Placeholder(column) for column in self.values),
        )
        return statement.as_string(admin)


def sample_row(admin: psycopg.Connection[tuple[object, ...]], table: str, workspace: UUID) -> Row:
    columns = [Column(str(n), str(t), bool(nn), bool(d)) for n, t, nn, d in admin.execute(COLUMNS, (table,))]
    literals = {**_literals(admin, table), **SAMPLE_OVERRIDES.get(table, {})}
    values: dict[str, str] = {}
    for column in columns:
        needed = column.not_null and not column.has_default
        if column.name == "workspace_id" or needed or column.name in literals:
            values[column.name] = (
                str(workspace) if column.name == "workspace_id" else _value(column, literals)
            )
    if table == "ai.fact":
        values["id"] = f"kpi_value.{secrets.token_hex(6)}"
    return Row(table, values)


def seed(admin: psycopg.Connection[tuple[object, ...]], row: Row) -> None:
    with admin.transaction():
        admin.execute("SET LOCAL session_replication_role = replica")
        admin.execute(sql.SQL(row.insert_sql(admin)), row.values)


# Builds one valid sample row for any table with workspace_id, from the catalogue, for the isolation tests.
