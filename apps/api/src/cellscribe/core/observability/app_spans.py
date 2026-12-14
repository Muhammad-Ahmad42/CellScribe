from fastapi import FastAPI
from opentelemetry.instrumentation.fastapi import FastAPIInstrumentor
from opentelemetry.metrics import MeterProvider
from opentelemetry.trace import Span, TracerProvider
from starlette.types import ASGIApp

from cellscribe.core.error_containment import ContainErrors

SERVER_SPAN = "cellscribe_server_span"
TRACE_ATTRIBUTE = "cellscribe.trace_id"


def remember_span(span: Span, scope: dict[str, object]) -> None:
    state = scope.setdefault("state", {})
    if isinstance(state, dict):
        state[SERVER_SPAN] = span


def link_trace(span: Span, scope: dict[str, object], message: dict[str, object]) -> None:
    state = scope.get("state")
    if not isinstance(state, dict):
        return
    server, trace_id = state.get(SERVER_SPAN), state.get("trace_id")
    if isinstance(server, Span) and isinstance(trace_id, str):
        server.set_attribute(TRACE_ATTRIBUTE, trace_id)


def instrument_app(app: FastAPI, tracers: TracerProvider | None, meters: MeterProvider | None) -> None:
    outer = app.build_middleware_stack

    def inner() -> ASGIApp:
        stack = outer()
        return stack.app if isinstance(stack, ContainErrors) else stack

    app.__dict__["build_middleware_stack"] = inner
    FastAPIInstrumentor.instrument_app(
        app,
        tracer_provider=tracers,
        meter_provider=meters,
        server_request_hook=remember_span,
        client_response_hook=link_trace,
        excluded_urls="healthz",
    )
    instrumented = app.build_middleware_stack
    app.__dict__["build_middleware_stack"] = lambda: ContainErrors(instrumented())


# Puts the FastAPI spans inside the error-containment layer and tags each request span with its trace_id.
