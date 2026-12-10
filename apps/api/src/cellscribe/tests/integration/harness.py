import re
import secrets
from collections.abc import AsyncIterator, Iterator
from contextlib import asynccontextmanager, contextmanager
from dataclasses import dataclass, field
from pathlib import Path

import psycopg
from alembic import command
from alembic.config import Config
from sqlalchemy import URL
from sqlalchemy.exc import DBAPIError
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.pool import NullPool
from testcontainers.community.postgres import PostgresContainer

from cellscribe.core.db.bootstrap import run_bootstrap
from cellscribe.core.db.engine import session_factory

API_ROOT = Path(__file__).resolve().parents[4]
COMPOSE_FILE = API_ROOT.parents[1] / "infra" / "compose.yaml"
DATABASE = "cellscribe"
SUPERUSER = "cs_test_super"
LOGINS = ("cs_app", "cs_support", "cs_scheduler", "cs_operator", "cs_migrator")
Admin = psycopg.Connection[tuple[object, ...]]
_IMAGE = re.compile(r"image:\s*(pgvector/pgvector:\S+@sha256:[0-9a-f]{64})")


def pinned_image() -> str:
    found = _IMAGE.search(COMPOSE_FILE.read_text(encoding="utf-8"))
    if found is None:
        raise RuntimeError("the pinned PostgreSQL image is missing from infra/compose.yaml")
    return found.group(1)


@dataclass(frozen=True)
class Database:
    host: str
    port: int
    passwords: dict[str, str] = field(repr=False)

    def url(self, login: str, name: str = DATABASE) -> URL:
        return URL.create(
            "postgresql+psycopg",
            username=login,
            password=self.passwords[login],
            host=self.host,
            port=self.port,
            database=name,
        )

    def admin(self, name: str = DATABASE) -> Admin:
        return psycopg.connect(
            host=self.host,
            port=self.port,
            user=SUPERUSER,
            password=self.passwords[SUPERUSER],
            dbname=name,
            autocommit=True,
        )


@contextmanager
def running_postgres() -> Iterator[Database]:
    passwords = {login: secrets.token_urlsafe(24) for login in (SUPERUSER, *LOGINS)}
    container = PostgresContainer(
        pinned_image(),
        username=SUPERUSER,
        password=passwords[SUPERUSER],
        dbname=DATABASE,
        driver="psycopg",
    )
    try:
        container.start()
        port = int(container.get_exposed_port(5432))
        yield Database(host=container.get_container_host_ip(), port=port, passwords=passwords)
    finally:
        container.stop()


def bootstrap(database: Database, name: str = DATABASE) -> None:
    conninfo = psycopg.conninfo.make_conninfo(
        host=database.host, port=database.port, user=SUPERUSER, password=database.passwords[SUPERUSER]
    )
    run_bootstrap(conninfo, name, {login: database.passwords[login] for login in LOGINS})


def alembic_config(database: Database, name: str = DATABASE) -> Config:
    config = Config(toml_file=str(API_ROOT / "pyproject.toml"))
    config.attributes["url"] = database.url("cs_migrator", name)
    return config


def migrate(database: Database, revision: str = "head", name: str = DATABASE) -> None:
    command.upgrade(alembic_config(database, name), revision)


def rollback(database: Database, revision: str, name: str = DATABASE) -> None:
    command.downgrade(alembic_config(database, name), revision)


@asynccontextmanager
async def sessions(
    database: Database, login: str = "cs_app"
) -> AsyncIterator[async_sessionmaker[AsyncSession]]:
    engine = create_async_engine(database.url(login), poolclass=NullPool)
    try:
        yield session_factory(engine)
    finally:
        await engine.dispose()


def sqlstate(error: BaseException) -> str | None:
    original = error.orig if isinstance(error, DBAPIError) else error
    return getattr(original, "sqlstate", None)


# Starts the pinned PostgreSQL image without Ryuk, bootstraps it, migrates it and opens logins for the tests.
