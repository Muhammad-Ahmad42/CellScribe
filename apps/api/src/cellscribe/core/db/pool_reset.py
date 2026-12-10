from sqlalchemy import event
from sqlalchemy.engine.interfaces import DBAPIConnection
from sqlalchemy.ext.asyncio import AsyncEngine
from sqlalchemy.pool import ConnectionPoolEntry, PoolResetState

RESET_STATEMENT = "RESET ALL"


def reset_connection(
    dbapi_connection: DBAPIConnection, _record: ConnectionPoolEntry, state: PoolResetState
) -> None:
    dbapi_connection.rollback()
    if state.terminate_only:
        return
    cursor = dbapi_connection.cursor()
    try:
        cursor.execute(RESET_STATEMENT)
    finally:
        cursor.close()
    dbapi_connection.commit()


def install_pool_reset(engine: AsyncEngine) -> None:
    event.listen(engine.sync_engine, "reset", reset_connection)


# B100: a connection back in the pool is rolled back and RESET ALL, so no session-level app.* setting leaks.
