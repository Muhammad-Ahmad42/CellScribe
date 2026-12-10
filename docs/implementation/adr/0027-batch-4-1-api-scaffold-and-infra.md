# ADR 0027 · The API scaffold and local services of batch 4.1

- **Status:** accepted with "go" on 10 Dec 2026 (proposed with the batch 4.1 report, 8 Dec 2026). The installs (Python 3.12 through uv, FastAPI and the test tools) and the container images were approved by the user on 8 Dec 2026.
- **Scope:** `apps/api` (uv, ruff, mypy, pytest, the app factory, settings, a liveness endpoint, problem+json errors) and `infra/` (Docker Compose with PostgreSQL 18 and pgvector, Keycloak, Mailpit and Caddy) [10b §1, batch 4.1]. No database code, models, migrations, auth, jobs or module routers; no Keycloak realm (4.3); no ClamAV or object storage.
- **Checked on 8 Dec 2026:** PyPI versions, licences and upload times with `node scripts/versions/check-versions.mjs` and the PyPI JSON API; image tags and digests with the Docker Hub and Quay read-only tag APIs; current APIs with Context7 (FastAPI exception handlers; Keycloak 26.8 health checks on the management port; Mailpit's health endpoints). Nothing in ADR 0006's tables was taken on trust.
- **Rule kept from ADR 0012:** a version published less than a day before the install is passed over for the one before it.

## Python packages (exact pins, `apps/api/pyproject.toml`, locked in `uv.lock`)

| Package | Pinned | Licence | Where | Note |
| --- | --- | --- | --- | --- |
| Python | 3.12.16 | PSF-2.0 | `.python-version` | Installed by uv; `requires-python = ">=3.12,<3.13"` |
| fastapi | 0.165.2 | MIT | runtime | Brings starlette 1.10.0, pydantic 2.14.4 and, new in this line, `opentelemetry-api` 1.46.1 |
| uvicorn | 0.55.0 | BSD-3-Clause | runtime | Not 0.56.0, published 7 Dec, under a day old; no `[standard]` extra |
| ruff | 0.17.6 | MIT | dev | |
| mypy | 2.4.1 | MIT | dev | Chosen over pyright: CLAUDE.md fixes `uv run mypy .`; strict mode |
| pytest | 9.2.0 | MIT | dev | `integration` marker registered, `--strict-markers` |
| httpx2 | 2.18.1 | BSD-3-Clause | dev | Starlette 1.10's test client prefers it and marks `httpx` deprecated; FastAPI's docs list it for `TestClient`. Brings `httpcore2` and `truststore`. Uploaded 7 Dec at 12:51 UTC (the security review's PyPI check), so just over a day old when installed |
| uv | 0.13.13 | MIT or Apache-2.0 | tool | Already on the machine |

`uv.lock` also names `httpx2-jsfetch` 1.0, for browser builds of Python only; it is never installed here. `pathspec` (MPL-2.0) comes with mypy for development only. The release bill of materials is built from runtime dependencies (`uv export --no-dev`).

## Container images (`infra/compose.yaml`)

Each is pinned by tag and by the digest of its multi-platform index.

| Service | Image and tag | Digest | Licence | Note |
| --- | --- | --- | --- | --- |
| postgres | `pgvector/pgvector:0.8.7-pg18-trixie` | `sha256:ab49524d18df7200b74ac9a475e1db6297fc1eb57da4c214c63d10ecc4b754fa` | PostgreSQL License (PostgreSQL and pgvector) | pgvector 1.0.0 was published on 8 Dec, under a day old: 0.8.7 (12 Nov) is pinned. PostgreSQL 18, as the Architecture asks; the minor version is the image's |
| keycloak | `quay.io/keycloak/keycloak:26.8.2` | `sha256:b12c63c23040beff917078db3d32acfefae21383dc96362cd4b47dd7a9e3ec43` | Apache-2.0 | The rebuild `26.8.2-4` of 7 Dec |
| mailpit | `axllent/mailpit:v1.34.1` | `sha256:1c0beb8db617aa61841cfcbb166529a6c246f606059038e3b0bf08d609fbfb3d` | MIT | |
| proxy | `caddy:2.11.9-alpine` | `sha256:003a97808e781aa9f7e75cc2f43d34d461099031faf5e20faefb9f61126836f0` | Apache-2.0 | |

## Decisions

1. **No build backend.** `tool.uv.package = false`; pytest (`pythonpath`), mypy (`mypy_path`) and ruff (`src`) find `cellscribe` in `src/`. This avoids downloading `uv_build` or another backend. **Inferred**; a backend is added when an image or wheel is built (Phase 4 release work).
2. **Settings** come from environment variables in `core/config.py`, validated by a frozen Pydantic model, with no `pydantic-settings` (not approved). Two for now: `CELLSCRIBE_ENVIRONMENT` (`development`, `test`, `production`), which is required, and `CELLSCRIBE_API_DOCS`, off unless set to `true`. A missing environment or an unknown value stops the start, so a forgotten setting never opens a development behaviour (security review M1).
3. **App factory.** `create_app()` in `main.py`, with no module-level app; Uvicorn starts it with `--factory`.
4. **Liveness at `GET /healthz`**, outside `/v1` and left out of the OpenAPI document, since the contract has no health path. **Inferred**: the proxy and container checks need one. A readiness check that reaches PostgreSQL comes with the database code in 4.2.
5. **Problem+json.** `core/problems.py` lists the shared types with the contract's titles (`unauthenticated`, `forbidden`, `not-found`, `validation`, `rate-limited`, `unavailable`); `core/error_handlers.py` answers every `ProblemError`, HTTP error, validation error and unexpected error with `application/problem+json`. Other statuses get `/problems/http-<status>` with the standard phrase (**inferred**); unexpected errors get `/problems/internal`, "Something went wrong", with no detail (**inferred**; `internal` entered the contract on 9 Dec 2026 under P279, `http-<status>` has not, see B98). `errors[]` carries a JSON Pointer without the `body` or `query` prefix, as the contract's examples show. Headers such as `Allow` are kept.
6. **Trace ID.** The trace part of a valid W3C `traceparent` header, else 32 random hex digits (**inferred**, until OpenTelemetry is wired).
7. **Ports,** all on 127.0.0.1: PostgreSQL 55440 (55432 is taken by another PostgreSQL on this machine), Keycloak 8180 (its management port 9000 stays inside), Mailpit SMTP 1025 and web 8025, the proxy 8088. Ports 3000, 3010 and 3750 are not used. The API's own development port is 8000.
8. **Credentials** only from required variables (`${NAME:?…}`), with no defaults: the PostgreSQL superuser and the Keycloak bootstrap admin. Mailpit has none and listens on loopback only. Their names are in `infra/env.example`.
9. **Keycloak** runs `start-dev` with its own dev-file store in a volume (**inferred**), not PostgreSQL, so 4.1 needs no database user for it. It moves to its own database and user in PostgreSQL in 4.3 (P277).
10. **Caddy** shares the machine's network and listens on 127.0.0.1:8088 only, with its admin port off and every capability dropped but `NET_BIND_SERVICE` (P278). It answers `/proxy-health` itself and forwards everything else to the web tier at `CELLSCRIBE_WEB_UPSTREAM`, by default `127.0.0.1:3100`, where `pnpm run dev` now listens. Docker Desktop needs host networking switched on. No TLS locally (`auto_https off`). It accepts only the hosts `localhost` and `127.0.0.1` (others get 421) and removes forwarding, rewrite and trace headers a client could forge (security review M2). The upload limit (P63, B76 N6) and the trusted client-address header (ADR 0005) come when the API sits behind it.11. **Healthchecks.** PostgreSQL `pg_isready`; Keycloak the Bash TCP check on `/health/ready` at port 9000 from Keycloak's own health guide (the image has no curl or wget); Mailpit its `/mailpit readyz` command; Caddy BusyBox `wget` on `/proxy-health`. Each service runs with `no-new-privileges` and restarts only after a failure, so the stack does not come back at every boot.

## Consequences

- **Proven on 9 Dec 2026** with a throwaway copy (project `cellscribe-check`, random passwords, removed afterwards): all four services report healthy, so `/mailpit readyz` exists in v1.34.1, the Keycloak and proxy checks work, and PostgreSQL 18.7 keeps its data under `/var/lib/postgresql` (the mount used here) with pgvector 0.8.7 installable. Through the proxy, forged `X-Real-IP`, `Forwarded`, `X-Forwarded-For`, `Traceparent`, `X-Middleware-Subrequest` and `X-Original-URL` never reached the web app; an unknown host got 421 and `/proxy-health` 200. Only 127.0.0.1 listeners were opened.
- CI has no API job yet; adding one brings a new GitHub Action (`astral-sh/setup-uv`), which waits for approval.
- The licence list for the self-hosted package gains nothing new that is not permissive; psycopg (LGPL) arrives with 4.2.
