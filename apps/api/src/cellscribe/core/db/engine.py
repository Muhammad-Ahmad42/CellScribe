from sqlalchemy.ext.asyncio import AsyncEngine, AsyncSession, async_sessionmaker, create_async_engine

from cellscribe.core.db.pool_reset import install_pool_reset
from cellscribe.core.db.settings import DatabaseSettings, database_url

APPLICATION_NAME = "cellscribe-api"


def create_database_engine(
    settings: DatabaseSettings, *, pool_size: int = 10, max_overflow: int = 5
) -> AsyncEngine:
    engine = create_async_engine(
        database_url(settings),
        pool_size=pool_size,
        max_overflow=max_overflow,
        pool_pre_ping=True,
        pool_reset_on_return=None,
        connect_args={"application_name": APPLICATION_NAME},
    )
    install_pool_reset(engine)
    return engine


def session_factory(engine: AsyncEngine) -> async_sessionmaker[AsyncSession]:
    return async_sessionmaker(engine, expire_on_commit=False, autoflush=False)


# The async engine and session factory for one login, by default the cs_app pool, reset on every return.
