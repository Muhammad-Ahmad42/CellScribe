import logging
from collections.abc import Sequence

from sqlalchemy import text

from cellscribe.core.jobs.context import JobContext

logger = logging.getLogger("cellscribe.jobs")

BATCH_ROWS = 10000
PRUNES = (
    "core.prune_jobs",
    "core.prune_idempotency",
    "core.prune_rate_limits",
    "delivery.prune_notifications",
    "core.prune_model_calls",
)
PURGES = (
    "core.purge_model_call_text",
    "intake.purge_rejects",
    "intake.purge_message_text",
    "intake.purge_duplicates",
    "intake.purge_source_tests",
    "core.purge_topology_rejects",
    "core.purge_load_rows",
    "core.purge_agent_checkpoints",
)
_CALLS = {name: text(f"SELECT {name}()") for name in (*PRUNES, *PURGES)}


async def _drain(context: JobContext, name: str) -> int:
    removed = 0
    while True:
        async with context.transaction() as session:
            rows = int(await session.scalar(_CALLS[name]) or 0)
        removed += rows
        if rows < BATCH_ROWS:
            return removed


async def _drain_all(context: JobContext, names: Sequence[str]) -> None:
    for name in names:
        await context.set_step(name.split(".", 1)[1])
        removed = await _drain(context, name)
        logger.info("%s removed or cleared %s rows", name, removed)


async def sweep(context: JobContext) -> None:
    async with context.transaction() as session:
        failed = await session.scalar(text("SELECT core.sweep_jobs()"))
    if failed:
        logger.info("the job sweep dead-lettered %s jobs", failed)


async def partition_upkeep(context: JobContext) -> None:
    async with context.transaction() as session:
        made = await session.scalar(text("SELECT core.create_partitions()"))
    async with context.transaction() as session:
        dropped = await session.scalar(text("SELECT core.drop_expired_partitions()"))
    logger.info("partition upkeep made %s and dropped %s partitions", made, dropped)


async def prune(context: JobContext) -> None:
    await _drain_all(context, PRUNES)


async def purge(context: JobContext) -> None:
    await _drain_all(context, PURGES)


# Core upkeep kinds: the job sweep, partitions, prunes and 90-day purges, each batch in its own transaction.
