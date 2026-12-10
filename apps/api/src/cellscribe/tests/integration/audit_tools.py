import asyncio
import json
from uuid import UUID

import psycopg
from sqlalchemy import text

from cellscribe.core.tenancy import open_transaction
from cellscribe.tests.integration import seed
from cellscribe.tests.integration.calls import As, run
from cellscribe.tests.integration.harness import Admin, Database, sessions

INSERT_EVENT = (
    "INSERT INTO audit.event (workspace_id, actor, action, target, detail) "
    "VALUES (:w, :actor, :action, :target, CAST(:detail AS jsonb))"
)
VERIFY = "SELECT * FROM audit.verify_chain()"
Verdict = tuple[int, int | None, int | None, str | None]


def fresh_workspace(database: Database) -> UUID:
    with database.admin() as admin:
        return seed.workspace(admin, seed.organisation(admin))


def write_events(database: Database, workspace: UUID, count: int, actor: str = "system") -> None:
    for number in range(count):
        params = {
            "w": workspace,
            "actor": actor,
            "action": "report.approved" if number % 2 else "mail.sent",
            "target": f"report:{number}|odd",
            "detail": json.dumps({"n": number, "text": "a|b"}),
        }
        assert run(database, INSERT_EVENT, params, As(workspace=workspace)) == 1


def verdict(database: Database, workspace: UUID) -> Verdict:
    found = run(database, VERIFY, who=As(workspace=workspace))
    assert isinstance(found, list), found
    checked, last, broken, reason = found[0]
    return (
        int(str(checked)),
        None if last is None else int(str(last)),
        None if broken is None else int(str(broken)),
        None if reason is None else str(reason),
    )


def tamper(admin: Admin, statements: list[str], workspace: UUID) -> None:
    with admin.transaction():
        admin.execute("SET LOCAL session_replication_role = replica")
        for statement in statements:
            admin.execute(statement.replace(":w", "%(w)s"), {"w": workspace})


def as_owner(database: Database, statement: str) -> str | None:
    url = database.url("cs_migrator")
    with psycopg.connect(
        host=url.host, port=url.port, user=url.username, password=url.password, dbname=url.database
    ) as connection:
        connection.autocommit = True
        connection.execute("SET ROLE cs_owner")
        try:
            connection.execute(statement)
        except psycopg.Error as error:
            return error.sqlstate
    return None


def actions(admin: Admin, workspace: UUID) -> list[str]:
    rows = admin.execute(
        "SELECT action FROM audit.event WHERE workspace_id = %s ORDER BY seq", (workspace,)
    ).fetchall()
    return [str(row[0]) for row in rows]


def org_actions(admin: Admin, organisation: object) -> list[tuple[str, object, object]]:
    rows = admin.execute(
        "SELECT action, ref_workspace_id, ref_seq FROM audit.org_event "
        "WHERE organisation_id = %s ORDER BY seq",
        (organisation,),
    ).fetchall()
    return [(str(action), workspace, seq) for action, workspace, seq in rows]


async def _writer(database: Database, workspace: UUID, writer: int, count: int) -> None:
    async with sessions(database) as pool:
        for number in range(count):
            async with open_transaction(pool, workspace_id=workspace, user_id=None) as session:
                params = {"w": workspace, "actor": "system", "action": f"load.finished.{writer}"}
                await session.execute(
                    text(INSERT_EVENT), {**params, "target": f"load:{number}", "detail": "{}"}
                )


async def _concurrently(database: Database, workspaces: list[UUID], writers: int, count: int) -> None:
    await asyncio.gather(
        *(
            _writer(database, workspace, writer, count)
            for workspace in workspaces
            for writer in range(writers)
        )
    )


def write_concurrently(database: Database, workspaces: list[UUID], writers: int, count: int) -> None:
    asyncio.run(_concurrently(database, workspaces, writers, count))


# Helpers for the audit tests: event writers, the chain verdict, superuser tampering and owner attempts.
