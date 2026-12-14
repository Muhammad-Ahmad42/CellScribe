import asyncio
import logging
import os
import signal
import socket
from collections.abc import Mapping

from sqlalchemy.ext.asyncio import AsyncEngine

from cellscribe.core.db.engine import create_database_engine
from cellscribe.core.db.login_check import refuse_unsafe_login
from cellscribe.core.db.settings import Login, load_database_settings

logger = logging.getLogger("cellscribe.jobs")


def log_loop_error(loop: asyncio.AbstractEventLoop, context: dict[str, object]) -> None:
    error = context.get("exception")
    name = type(error).__name__ if error is not None else "none"
    logger.error("unhandled error in the event loop: %s", name)


def quiet_loop_errors() -> None:
    asyncio.get_running_loop().set_exception_handler(log_loop_error)


def stop_on_signals() -> asyncio.Event:
    stopping = asyncio.Event()
    loop = asyncio.get_running_loop()
    for number in (signal.SIGTERM, signal.SIGINT):
        loop.add_signal_handler(number, stopping.set)
    return stopping


def process_name(role: str) -> str:
    return f"{role}-{socket.gethostname()}-{os.getpid()}"


async def checked_engine(login: Login, environ: Mapping[str, str], pool_size: int = 4) -> AsyncEngine:
    engine = create_database_engine(
        load_database_settings(login, environ), pool_size=pool_size, max_overflow=0
    )
    try:
        await refuse_unsafe_login(engine)
    except BaseException:
        await engine.dispose()
        raise
    return engine


# Shared by the worker and scheduler: stop on SIGTERM, a name, a checked pool, loop errors logged by class.
