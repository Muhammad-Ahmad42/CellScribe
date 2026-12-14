# Observability

A local stack for traces, metrics and logs: `grafana/otel-lgtm` (Grafana, Tempo, Loki, Prometheus and an OpenTelemetry collector in one container). It listens on 127.0.0.1 only.

| Port | What |
| --- | --- |
| 3000 | Grafana (first sign-in `admin` / `admin`; change it at once) |
| 4317 | OTLP over gRPC |
| 4318 | OTLP over HTTP (the API and workers use this one) |

## Start and stop

From the repository root:

```
docker compose -f infra/observability/compose.yaml --profile observability up -d
docker compose -f infra/observability/compose.yaml --profile observability down
```

Data lives in the volume `lgtm-data`; `down` keeps it.

## Switch the API, worker and scheduler on

Everything is off until these variables are set (names are in `infra/env.example`):

| Variable | Effect |
| --- | --- |
| `CELLSCRIBE_OTEL_ENDPOINT` | Turns traces and metrics on; for this stack `http://127.0.0.1:4318` |
| `CELLSCRIBE_OTEL_SERVICE_NAME` | Optional; names the process in Grafana (defaults: `cellscribe-api`, `cellscribe-worker`, `cellscribe-scheduler`) |
| `CELLSCRIBE_OTEL_SAMPLE_RATIO` | Optional, 0 to 1, default 1 |
| `CELLSCRIBE_SENTRY_DSN` | Turns error reports on; reports hold the exception type, the stack and the request path only |

## What to look at

- Traces (Tempo): one span per request and per database statement; a span per job named `job <kind>`. Each request span has the attribute `cellscribe.trace_id`, the same ID that is in the problem+json body and in the log line, so an error report leads straight to its trace.
- Metrics (Prometheus): request rate, latency and errors from the HTTP server metrics; `cellscribe_jobs`, `cellscribe_job_duration`, `cellscribe_jobs_queue_depth`, `cellscribe_jobs_queue_age` and `cellscribe_model_cost`.
- Logs stay JSON on stderr; ship them with the container log driver if you want them in Loki.

A dev stack, not a production one: no sign-in hardening, no retention beyond the volume. Production observability is chosen with the deployment (batch 8.4).
