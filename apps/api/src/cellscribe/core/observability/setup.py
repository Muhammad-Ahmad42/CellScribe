import logging
from collections.abc import Callable, Mapping
from dataclasses import dataclass, field
from typing import Any, cast

import sentry_sdk
from fastapi import FastAPI
from opentelemetry.exporter.otlp.proto.http.metric_exporter import OTLPMetricExporter
from opentelemetry.exporter.otlp.proto.http.trace_exporter import OTLPSpanExporter
from opentelemetry.instrumentation.sqlalchemy import SQLAlchemyInstrumentor
from opentelemetry.sdk.metrics import MeterProvider
from opentelemetry.sdk.metrics.export import MetricReader, PeriodicExportingMetricReader
from opentelemetry.sdk.resources import SERVICE_NAME, Resource
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.export import BatchSpanProcessor, SimpleSpanProcessor, SpanExporter
from opentelemetry.sdk.trace.sampling import ParentBased, TraceIdRatioBased

from cellscribe.core.observability import telemetry
from cellscribe.core.observability.app_spans import instrument_app
from cellscribe.core.observability.log_link import link_logs_to_spans
from cellscribe.core.observability.scrub import drop_breadcrumb, scrub_event
from cellscribe.core.observability.settings import ObservabilitySettings, load_observability
from cellscribe.core.observability.telemetry import Telemetry

logger = logging.getLogger("cellscribe.observability")


_sqlalchemy = cast("Callable[[], Any]", SQLAlchemyInstrumentor)


@dataclass(frozen=True)
class Overrides:
    span_exporter: SpanExporter | None = None
    metric_reader: MetricReader | None = None


@dataclass
class Observability:
    enabled: bool = False
    tracers: TracerProvider | None = None
    meters: MeterProvider | None = None
    instrumented: list[str] = field(default_factory=list)

    def shutdown(self) -> None:
        if "sqlalchemy" in self.instrumented:
            _sqlalchemy().uninstrument()
        telemetry.activate(None)
        if self.tracers is not None:
            self.tracers.shutdown()
        if self.meters is not None:
            self.meters.shutdown()


def _providers(settings: ObservabilitySettings, overrides: Overrides) -> Observability:
    span_exporter = overrides.span_exporter
    reader = overrides.metric_reader
    if span_exporter is None and settings.otlp_endpoint is not None:
        span_exporter = OTLPSpanExporter(endpoint=f"{settings.otlp_endpoint.rstrip('/')}/v1/traces")
    if reader is None and settings.otlp_endpoint is not None:
        exporter = OTLPMetricExporter(endpoint=f"{settings.otlp_endpoint.rstrip('/')}/v1/metrics")
        reader = PeriodicExportingMetricReader(exporter)
    if span_exporter is None and reader is None:
        return Observability()
    resource = Resource.create(
        {SERVICE_NAME: settings.service, "deployment.environment": settings.environment}
    )
    tracers = TracerProvider(resource=resource, sampler=ParentBased(TraceIdRatioBased(settings.sample_ratio)))
    if span_exporter is not None:
        keep = SimpleSpanProcessor if overrides.span_exporter is not None else BatchSpanProcessor
        tracers.add_span_processor(keep(span_exporter))
    meters = MeterProvider(resource=resource, metric_readers=[reader] if reader is not None else [])
    telemetry.activate(Telemetry(tracers.get_tracer("cellscribe"), meters.get_meter("cellscribe")))
    return Observability(enabled=True, tracers=tracers, meters=meters)


def _start_sentry(settings: ObservabilitySettings) -> None:
    sentry_sdk.init(
        dsn=settings.sentry_dsn,
        environment=settings.environment,
        max_request_body_size="never",
        traces_sample_rate=None,
        before_send=cast(Any, scrub_event),
        before_breadcrumb=cast(Any, drop_breadcrumb),
    )


def _start(settings: ObservabilitySettings, overrides: Overrides) -> Observability:
    handle = _providers(settings, overrides)
    if settings.errors_on:
        _start_sentry(settings)
    if handle.enabled:
        link_logs_to_spans()
        _sqlalchemy().instrument(tracer_provider=handle.tracers, meter_provider=handle.meters)
        handle.instrumented.append("sqlalchemy")
        logger.info("observability on for %s", settings.service)
    return handle


def setup_observability(
    app: FastAPI, environ: Mapping[str, str], overrides: Overrides | None = None
) -> Observability:
    settings = load_observability(environ, "cellscribe-api")
    handle = _start(settings, overrides or Overrides())
    if handle.enabled:
        instrument_app(app, handle.tracers, handle.meters)
        handle.instrumented.append("fastapi")
    return handle


def setup_process_observability(
    environ: Mapping[str, str], service: str, overrides: Overrides | None = None
) -> Observability:
    return _start(load_observability(environ, service), overrides or Overrides())


# Switches on traces, metrics and error reports for the API (setup_observability) or a worker process.
