import asyncio

from opentelemetry.sdk.metrics.export import InMemoryMetricReader
from opentelemetry.sdk.trace.export.in_memory_span_exporter import InMemorySpanExporter

from cellscribe.core.observability import telemetry
from cellscribe.core.observability.queue_probe import run_queue_probe
from cellscribe.core.observability.setup import Overrides, setup_process_observability


def test_probe_feeds_the_queue_gauges() -> None:
    reader = InMemoryMetricReader()
    handle = setup_process_observability({}, "worker", Overrides(InMemorySpanExporter(), reader))

    async def probe() -> None:
        stop = asyncio.Event()

        async def read() -> tuple[int, float]:
            stop.set()
            return 7, 42.5

        await run_queue_probe(read, stop, every=0.01)

    try:
        asyncio.run(probe())
        active = telemetry.active()
        assert active is not None
        assert (active.queue.depth, active.queue.oldest_age_seconds) == (7, 42.5)
    finally:
        handle.shutdown()


# Covers the queue probe loop writing depth and age into the gauges' snapshot.
