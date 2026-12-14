import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from opentelemetry.sdk.metrics.export import InMemoryMetricReader
from opentelemetry.sdk.trace.export.in_memory_span_exporter import InMemorySpanExporter

from cellscribe.core.observability import telemetry
from cellscribe.core.observability.setup import Overrides, setup_observability, setup_process_observability

pytestmark = pytest.mark.integration


def test_observability_request_span_carries_the_trace_id(app: FastAPI) -> None:
    exporter = InMemorySpanExporter()
    handle = setup_observability(
        app, {}, Overrides(span_exporter=exporter, metric_reader=InMemoryMetricReader())
    )
    try:
        with TestClient(app, raise_server_exceptions=False) as client:
            response = client.get("/probe/forbidden")
        trace_id = response.json()["trace_id"]
        spans = [span for span in exporter.get_finished_spans() if span.attributes is not None]
        linked = [
            span
            for span in spans
            if span.attributes and span.attributes.get("cellscribe.trace_id") == trace_id
        ]
        assert len(linked) == 1
        assert linked[0].attributes is not None
        assert (
            linked[0].attributes.get(
                "http.status_code", linked[0].attributes.get("http.response.status_code")
            )
            == 403
        )
    finally:
        handle.shutdown()


def test_observability_health_checks_are_not_traced(app: FastAPI) -> None:
    exporter = InMemorySpanExporter()
    handle = setup_observability(app, {}, Overrides(span_exporter=exporter))
    try:
        with TestClient(app) as client:
            client.get("/healthz")
        assert exporter.get_finished_spans() == ()
    finally:
        handle.shutdown()


def test_observability_job_span_and_metrics() -> None:
    exporter, reader = InMemorySpanExporter(), InMemoryMetricReader()
    handle = setup_process_observability({}, "cellscribe-worker", Overrides(exporter, reader))
    try:
        telemetry.record_queue(4, 12.0)
        telemetry.record_model_cost(0.5, "model-a")
        with telemetry.job_span("load", "workspace"):
            pass
        names = [span.name for span in exporter.get_finished_spans()]
        assert "job load" in names
        data = reader.get_metrics_data()
        found = {
            m.name
            for r in (data.resource_metrics if data else [])
            for s in r.scope_metrics
            for m in s.metrics
        }
        assert {"cellscribe.jobs", "cellscribe.model.cost", "cellscribe.jobs.queue_depth"} <= found
    finally:
        handle.shutdown()


# Covers a request span with the trace_id, the health-check exclusion, and job spans and metrics, in memory.
