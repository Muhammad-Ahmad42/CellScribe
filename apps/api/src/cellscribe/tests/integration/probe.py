from uuid import UUID

from psycopg import sql
from sqlalchemy.exc import DBAPIError
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from cellscribe.core.tenancy import open_transaction
from cellscribe.tests.integration.harness import Admin, Database, sessions, sqlstate
from cellscribe.tests.integration.samples import sample_row

REFUSED = "42501"
GUARD_REFUSALS = {"workflow.approval": "CS409"}
Outcome = int | str


async def _attempt(
    pool: async_sessionmaker[AsyncSession], workspace: UUID | None, statement: str, params: dict[str, str]
) -> Outcome:
    try:
        async with open_transaction(pool, workspace_id=workspace, user_id=None) as session:
            connection = await session.connection()
            result = await connection.exec_driver_sql(statement, params)
            return int(result.scalar_one()) if result.returns_rows else int(result.rowcount)
    except DBAPIError as error:
        return sqlstate(error) or "error"


def _statements(admin: Admin, table: str) -> dict[str, str]:
    schema, name = table.split(".")
    target = sql.Identifier(schema, name)
    templates = {
        "read_all": "SELECT count(*) FROM {}",
        "read_others": "SELECT count(*) FROM {} WHERE workspace_id <> %(own)s::uuid",
        "update_other": "UPDATE {} SET workspace_id = workspace_id WHERE workspace_id = %(other)s::uuid",
        "delete_other": "DELETE FROM {} WHERE workspace_id = %(other)s::uuid",
        "move_own": "UPDATE {} SET workspace_id = %(other)s::uuid WHERE workspace_id = %(own)s::uuid",
    }
    return {key: sql.SQL(text).format(target).as_string(admin) for key, text in templates.items()}


async def probe(database: Database, admin: Admin, table: str, a: UUID, b: UUID) -> list[str]:
    queries = _statements(admin, table)
    ids = {"own": str(b), "other": str(a)}
    intruder = sample_row(admin, table, a)
    problems: list[str] = []
    async with sessions(database) as pool:
        unset = await _attempt(pool, None, queries["read_all"], {})
        others = await _attempt(pool, b, queries["read_others"], ids)
        insert = await _attempt(pool, b, intruder.insert_sql(admin), intruder.values)
        writes = [await _attempt(pool, b, queries[key], ids) for key in ("update_other", "delete_other")]
        moved = await _attempt(pool, b, queries["move_own"], ids)
    if unset not in (0, REFUSED):
        problems.append(f"{table}: {unset} rows with no setting")
    if others not in (0, REFUSED):
        problems.append(f"{table}: {others} rows of another workspace visible")
    if insert != REFUSED:
        problems.append(f"{table}: insert for another workspace gave {insert}")
    problems += [f"{table}: write on another workspace gave {w}" for w in writes if w not in (0, REFUSED)]
    if moved not in (0, REFUSED, GUARD_REFUSALS.get(table)):
        problems.append(f"{table}: moving a row to another workspace gave {moved}")
    return problems


def forced(admin: Admin, table: str) -> bool:
    row = admin.execute(
        "SELECT relrowsecurity AND relforcerowsecurity FROM pg_class WHERE oid = %s::regclass", (table,)
    ).fetchone()
    return bool(row and row[0])


def rows_of(admin: Admin, table: str, workspace: UUID) -> int:
    statement = sql.SQL("SELECT count(*) FROM {} WHERE workspace_id = %s").format(
        sql.Identifier(*table.split("."))
    )
    row = admin.execute(statement, (workspace,)).fetchone()
    return int(str(row[0])) if row else 0


# Probes one table as cs_app: no setting, another workspace's rows, and every kind of write into it.
