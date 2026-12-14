from collections.abc import Mapping
from dataclasses import dataclass

OTLP_ENDPOINT = "CELLSCRIBE_OTEL_ENDPOINT"
SERVICE_NAME = "CELLSCRIBE_OTEL_SERVICE_NAME"
SAMPLE_RATIO = "CELLSCRIBE_OTEL_SAMPLE_RATIO"
SENTRY_DSN = "CELLSCRIBE_SENTRY_DSN"
ENVIRONMENT = "CELLSCRIBE_ENVIRONMENT"


@dataclass(frozen=True)
class ObservabilitySettings:
    service: str
    environment: str
    otlp_endpoint: str | None = None
    sentry_dsn: str | None = None
    sample_ratio: float = 1.0

    @property
    def traces_on(self) -> bool:
        return self.otlp_endpoint is not None

    @property
    def errors_on(self) -> bool:
        return self.sentry_dsn is not None


def _text(environ: Mapping[str, str], name: str) -> str | None:
    value = environ.get(name, "").strip()
    return value or None


def _ratio(raw: str | None) -> float:
    if raw is None:
        return 1.0
    try:
        value = float(raw)
    except ValueError:
        return 1.0
    return min(max(value, 0.0), 1.0)


def load_observability(environ: Mapping[str, str], default_service: str) -> ObservabilitySettings:
    return ObservabilitySettings(
        service=_text(environ, SERVICE_NAME) or default_service,
        environment=_text(environ, ENVIRONMENT) or "unknown",
        otlp_endpoint=_text(environ, OTLP_ENDPOINT),
        sentry_dsn=_text(environ, SENTRY_DSN),
        sample_ratio=_ratio(_text(environ, SAMPLE_RATIO)),
    )


# Reads the observability variables; an unset endpoint or DSN leaves that part off.
