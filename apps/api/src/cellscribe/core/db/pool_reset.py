from sqlalchemy import event
from sqlalchemy.engine.interfaces import DBAPIConnection
from sqlalchemy.ext.asyncio import AsyncEngine
from sqlalchemy.pool import ConnectionPoolEntry, PoolResetState

RESET_STATEMENTS = (
    "RESET ROLE",
    "RESET ALL",
    "DISCARD TEMP",
    "UNLISTEN *",
    "SELECT pg_catalog.pg_advisory_unlock_all()",
)


def reset_connection(
    dbapi_connection: DBAPIConnection, _record: ConnectionPoolEntry, state: PoolResetState
) -> None:
    dbapi_connection.rollback()
    if state.terminate_only:
        return
    cursor = dbapi_connection.cursor()
    try:
        for statement in RESET_STATEMENTS:
            cursor.execute(statement)
    finally:
        cursor.close()
    dbapi_connection.commit()


def install_pool_reset(engine: AsyncEngine) -> None:
    event.listen(engine.sync_engine, "reset", reset_connection)


# B100: a returned connection is rolled back and reset (role, settings, temp tables, listens, advisory locks).
