import asyncio
import os
from collections.abc import Mapping

from cellscribe.core.jobs.process import checked_engine, quiet_loop_errors, stop_on_signals
from cellscribe.core.jobs.scheduler import Pace, Scheduler
from cellscribe.core.logs import configure_logging
from cellscribe.core.observability.setup import setup_process_observability


async def run_scheduler(
    environ: Mapping[str, str], stopping: asyncio.Event | None = None, pace: Pace | None = None
) -> None:
    quiet_loop_errors()
    stop = stopping or stop_on_signals()
    engine = await checked_engine("scheduler", environ, pool_size=2)
    try:
        await Scheduler(engine, pace).run(stop)
    finally:
        await engine.dispose()


def main() -> None:
    configure_logging()
    handle = setup_process_observability(os.environ, "cellscribe-scheduler")
    try:
        asyncio.run(run_scheduler(os.environ))
    finally:
        handle.shutdown()


if __name__ == "__main__":
    main()


# python -m cellscribe.scheduler: one copy at a time holds the lock and enqueues the due platform jobs.
