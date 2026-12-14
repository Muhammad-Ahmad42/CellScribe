from fastapi import FastAPI

from cellscribe.core.observability import telemetry
from cellscribe.core.observability.settings import load_observability
from cellscribe.core.observability.setup import setup_observability, setup_process_observability


def test_nothing_is_on_when_the_variables_are_unset() -> None:
    settings = load_observability({"CELLSCRIBE_ENVIRONMENT": "test"}, "cellscribe-api")
    assert settings.traces_on is False
    assert settings.errors_on is False


def test_blank_values_count_as_unset() -> None:
    settings = load_observability({"CELLSCRIBE_OTEL_ENDPOINT": "  ", "CELLSCRIBE_SENTRY_DSN": ""}, "x")
    assert settings.otlp_endpoint is None
    assert settings.sentry_dsn is None


def test_values_are_read_and_the_ratio_is_clamped() -> None:
    environ = {
        "CELLSCRIBE_OTEL_ENDPOINT": "http://127.0.0.1:4318",
        "CELLSCRIBE_OTEL_SAMPLE_RATIO": "7",
        "CELLSCRIBE_OTEL_SERVICE_NAME": "api-a",
    }
    settings = load_observability(environ, "cellscribe-api")
    assert settings.traces_on is True
    assert settings.sample_ratio == 1.0
    assert settings.service == "api-a"
    assert load_observability({"CELLSCRIBE_OTEL_SAMPLE_RATIO": "nope"}, "x").sample_ratio == 1.0


def test_api_setup_does_nothing_when_off() -> None:
    app = FastAPI()
    before = len(app.user_middleware)
    handle = setup_observability(app, {})
    assert handle.enabled is False
    assert len(app.user_middleware) == before
    assert telemetry.active() is None


def test_process_setup_does_nothing_when_off() -> None:
    handle = setup_process_observability({}, "cellscribe-worker")
    assert handle.enabled is False
    handle.shutdown()
    assert telemetry.active() is None


def test_recording_helpers_are_harmless_when_off() -> None:
    telemetry.record_queue(3, 1.5)
    telemetry.record_model_cost(0.02, "model-a")
    with telemetry.job_span("load", "workspace"):
        pass


# Covers the off-by-default switch: unset variables leave tracing, metrics and error reports untouched.
