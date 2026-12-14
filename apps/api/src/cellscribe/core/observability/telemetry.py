import time
from collections.abc import Iterator
from contextlib import contextmanager
from dataclasses import dataclass

from opentelemetry.metrics import CallbackOptions, Meter, Observation
from opentelemetry.trace import Status, StatusCode, Tracer

JOB_KIND = "cellscribe.job.kind"
JOB_SCOPE = "cellscribe.job.scope"


@dataclass
class QueueSnapshot:
    depth: int = 0
    oldest_age_seconds: float = 0.0


class Telemetry:
    def __init__(self, tracer: Tracer, meter: Meter) -> None:
        self.tracer = tracer
        self.queue = QueueSnapshot()
        self.jobs = meter.create_counter("cellscribe.jobs", unit="1", description="Jobs finished by outcome")
        self.job_seconds = meter.create_histogram("cellscribe.job.duration", unit="s")
        self.model_cost = meter.create_counter(
            "cellscribe.model.cost", unit="USD", description="Model-call cost as booked by the spend meter"
        )
        meter.create_observable_gauge("cellscribe.jobs.queue_depth", callbacks=[self._depth], unit="1")
        meter.create_observable_gauge("cellscribe.jobs.queue_age", callbacks=[self._age], unit="s")

    def _depth(self, options: CallbackOptions) -> Iterator[Observation]:
        yield Observation(self.queue.depth)

    def _age(self, options: CallbackOptions) -> Iterator[Observation]:
        yield Observation(self.queue.oldest_age_seconds)


class Slot:
    current: Telemetry | None = None


def activate(telemetry: Telemetry | None) -> None:
    Slot.current = telemetry


def active() -> Telemetry | None:
    return Slot.current


def record_queue(depth: int, oldest_age_seconds: float) -> None:
    if Slot.current is not None:
        Slot.current.queue = QueueSnapshot(depth, oldest_age_seconds)


def record_model_cost(amount: float, model: str) -> None:
    if Slot.current is not None and amount >= 0:
        Slot.current.model_cost.add(amount, {"model": model})


@contextmanager
def job_span(kind: str, scope: str) -> Iterator[None]:
    telemetry = Slot.current
    if telemetry is None:
        yield
        return
    attributes = {JOB_KIND: kind, JOB_SCOPE: scope}
    started = time.monotonic()
    outcome = "ok"
    with telemetry.tracer.start_as_current_span(f"job {kind}", attributes=attributes) as span:
        try:
            yield
        except BaseException as error:
            outcome = "error"
            span.set_status(Status(StatusCode.ERROR, type(error).__name__))
            raise
        finally:
            telemetry.jobs.add(1, {**attributes, "outcome": outcome})
            telemetry.job_seconds.record(time.monotonic() - started, attributes)


# Instruments and the active slot: a span per job, queue gauges, model-call cost; all no-ops when off.
