import asyncio

from alembic import context
from sqlalchemy import URL, Connection, pool, text
from sqlalchemy.ext.asyncio import create_async_engine

from cellscribe.core.db.settings import database_url, load_database_settings

OWNER_ROLE = "cs_owner"
VERSION_SCHEMA = "public"


def _url() -> URL:
    given = context.config.attributes.get("url")
    if isinstance(given, URL):
        return given
    return database_url(load_database_settings("migrator"))


def _run(connection: Connection) -> None:
    connection.execute(text(f"SET ROLE {OWNER_ROLE}"))
    context.configure(connection=connection, version_table_schema=VERSION_SCHEMA)
    with context.begin_transaction():
        context.run_migrations()


async def _migrate() -> None:
    engine = create_async_engine(_url(), poolclass=pool.NullPool)
    try:
        async with engine.connect() as connection:
            await connection.run_sync(_run)
            await connection.commit()
    finally:
        await engine.dispose()


if context.is_offline_mode():
    raise SystemExit("CellScribe migrations run online only, as cs_owner")
asyncio.run(_migrate())


# Alembic environment: logs in as the migrator, sets the role cs_owner, migrates in one transaction.
