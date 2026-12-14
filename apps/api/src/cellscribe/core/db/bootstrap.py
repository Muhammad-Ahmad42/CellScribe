import os
from collections.abc import Mapping

import psycopg
from psycopg import sql

from cellscribe.core.db.settings import (
    HOST_VARIABLE,
    LOGIN_ROLES,
    NAME_VARIABLE,
    PORT_VARIABLE,
    password_variable,
)

Statement = sql.SQL | sql.Composed

SCRAM_PREFIX = "SCRAM-SHA-256$"
ADMIN_VARIABLES = ("CELLSCRIBE_POSTGRES_USER", "CELLSCRIBE_POSTGRES_PASSWORD")

ROLE_ATTRIBUTES: Mapping[str, str] = {
    "cs_owner": "NOLOGIN NOBYPASSRLS",
    "cs_definer": "NOLOGIN BYPASSRLS",
    "cs_app": "LOGIN NOBYPASSRLS",
    "cs_support": "LOGIN NOBYPASSRLS",
    "cs_scheduler": "LOGIN NOBYPASSRLS",
    "cs_operator": "LOGIN NOBYPASSRLS",
    "cs_migrator": "LOGIN NOBYPASSRLS NOINHERIT",
}
_COMMON = "NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION"
_CONNECTING = ("cs_app", "cs_support", "cs_scheduler", "cs_operator", "cs_migrator")

LOGIN_TIMEOUTS: Mapping[str, tuple[str, str]] = {
    "cs_app": ("10s", "120s"),
    "cs_support": ("10s", "60s"),
    "cs_scheduler": ("30s", "300s"),
    "cs_operator": ("60s", "900s"),
    "cs_migrator": ("60s", "0"),
}
_SET_TIMEOUT = sql.SQL("ALTER ROLE {} SET {} = {}")


def timeout_statements() -> list[Statement]:
    statements: list[Statement] = []
    for role, (idle, whole) in LOGIN_TIMEOUTS.items():
        for setting, value in (("idle_in_transaction_session_timeout", idle), ("transaction_timeout", whole)):
            statements.append(
                _SET_TIMEOUT.format(sql.Identifier(role), sql.Identifier(setting), sql.Literal(value))
            )
    return statements


_CREATE_ROLE = sql.SQL(
    "DO $$ BEGIN IF NOT EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = {name}) "
    "THEN CREATE ROLE {role}; END IF; END $$"
)


def _role_statements() -> list[Statement]:
    statements: list[Statement] = []
    for role, attributes in ROLE_ATTRIBUTES.items():
        ident = sql.Identifier(role)
        statements.append(_CREATE_ROLE.format(name=sql.Literal(role), role=ident))
        statements.append(sql.SQL("ALTER ROLE {} " + _COMMON + " " + attributes).format(ident))
    return statements


def bootstrap_statements(database: str) -> list[Statement]:
    db = sql.Identifier(database)
    connecting = sql.SQL(", ").join(sql.Identifier(role) for role in _CONNECTING)
    return [
        *_role_statements(),
        *timeout_statements(),
        sql.SQL("GRANT cs_definer TO cs_owner WITH INHERIT TRUE, SET TRUE"),
        sql.SQL("GRANT cs_owner TO cs_migrator WITH INHERIT FALSE, SET TRUE"),
        sql.SQL("GRANT CONNECT ON DATABASE {} TO {}").format(db, connecting),
        sql.SQL("REVOKE CONNECT, TEMPORARY ON DATABASE {} FROM PUBLIC").format(db),
        sql.SQL("GRANT CREATE ON DATABASE {} TO cs_owner").format(db),
        sql.SQL("GRANT CREATE ON SCHEMA public TO cs_owner"),
        sql.SQL("CREATE EXTENSION IF NOT EXISTS vector"),
    ]


def password_statements(verifiers: Mapping[str, str]) -> list[Statement]:
    statements: list[Statement] = []
    for role, verifier in verifiers.items():
        if role not in _CONNECTING:
            raise ValueError(f"{role} is not a login role")
        if not verifier.startswith(SCRAM_PREFIX):
            raise ValueError(f"the password of {role} is not a SCRAM-SHA-256 verifier")
        statements.append(
            sql.SQL("ALTER ROLE {} PASSWORD {}").format(sql.Identifier(role), sql.Literal(verifier))
        )
    return statements


def scram_verifiers(
    connection: psycopg.Connection[tuple[object, ...]], passwords: Mapping[str, str]
) -> dict[str, str]:
    return {
        role: connection.pgconn.encrypt_password(password.encode(), role.encode(), b"scram-sha-256").decode()
        for role, password in passwords.items()
    }


def run_bootstrap(conninfo: str, database: str, passwords: Mapping[str, str]) -> None:
    with psycopg.connect(conninfo, dbname=database, autocommit=True) as connection:
        verifiers = scram_verifiers(connection, passwords)
        for statement in [*bootstrap_statements(database), *password_statements(verifiers)]:
            connection.execute(statement)


def passwords_from(environ: Mapping[str, str]) -> dict[str, str]:
    found: dict[str, str] = {}
    for login, role in LOGIN_ROLES.items():
        value = environ.get(password_variable(login), "")
        if value:
            found[role] = value
    return found


def main(environ: Mapping[str, str] | None = None) -> None:
    source = os.environ if environ is None else environ
    conninfo = psycopg.conninfo.make_conninfo(
        host=source[HOST_VARIABLE],
        port=source[PORT_VARIABLE],
        user=source[ADMIN_VARIABLES[0]],
        password=source[ADMIN_VARIABLES[1]],
    )
    run_bootstrap(conninfo, source[NAME_VARIABLE], passwords_from(source))


if __name__ == "__main__":
    main()


# Bootstrap run by the database owner: roles, logins, timeouts, SCRAM verifiers, no PUBLIC connect, extension.
