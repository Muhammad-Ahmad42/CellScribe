# CellScribe API

FastAPI and, later, the workers. The structure and rules are in `docs/implementation/07-backend-architecture.md` and the `backend-module` skill; the pinned versions are in ADR 0027 and ADR 0028.

## Stack

- Python 3.12 (`.python-version`), managed by uv. Exact pins in `pyproject.toml`; `uv.lock` is committed and never edited by hand.
- Runtime: FastAPI, Uvicorn, SQLAlchemy 2.1 (async, with greenlet), Alembic and psycopg 3 with its binary build. Settings come from environment variables through `core/config.py` and `core/db/settings.py`; no value has a default.
- Dev: ruff (lint and format), mypy in strict mode, pytest, `httpx2`, which Starlette's test client uses, and Testcontainers, with its Ryuk helper switched off.
- No build backend: `tool.uv.package = false`. pytest, mypy and ruff find the package through `src`.

## Layout

- `src/cellscribe/main.py` holds `create_app()`; there is no module-level app, so start Uvicorn with `--factory`.
- `core/problems.py` lists the shared problem types; `core/error_handlers.py` turns every error into problem+json with a `trace_id`. A service raises `ProblemError`.
- `core/health.py` serves `GET /healthz`, a liveness check outside `/v1` and outside the contract.
- `core/db/`: login settings, the async engine and session factory, the bootstrap, `rls.secure_tenant_table` (forced row-level security, the tenant policy and grants for every table with `workspace_id`) and `definer.hand_to_definer` (closes a definer function to PUBLIC and hands it to `cs_definer`).
- `core/tenancy.open_transaction(sessions, workspace_id=…, user_id=…)` is the only code that sets `app.workspace_id` and `app.user_id`; a test fails if `set_config('app.` appears anywhere else. `core/ids.uuid7()` makes keys.
- `core/jobs/`: the job registry (modules register `JobKind`s), the claim loop, the runner, the scheduler and core's platform kinds. `core/queue/` serves F4's jobs API. `core/operator.py` names the operator on the platform chain. `integrations/storage/`: keys built only by `workspace_key` and `platform_key`, the local-disk driver and signed links.
- `modules/intake/` (ADR 0033): `getFile`, the `ingest` job (scan, type check, hand-over to 5.2's `load`), types from content (`detect.py`), archive limits (`archives.py`), file-name cleaning (`names.py`) and F4's file resolver. `cellscribe/job_kinds.py` builds the registry of every kind; the app keeps it on `app.state.jobs` and the worker uses it. A handler raises `JobDeferredError(seconds)` to wait without using an attempt. `integrations/scanner/`: the hand-written ClamAV INSTREAM client; tests use `tests/fake_clamd.py`. `create_app()` refuses to start when a write route under a capability marked for the fresh check lacks it (`core/access/route_walk.py`). `main.py` mounts every router from its `ROUTERS` list. Shared intake helpers: `untrusted.py` (the `[U+XXXX]` escaping of email text), `effective_rules.py` (the attachment rules and their version), `upload_source.py` (a workspace's upload source). `core/rate_limits.py` counts fixed windows in `core.rate_limit` by a scope and the subject's hash. Support logins cannot read `intake.mail_message.body_masked` or `headers` (column grants, `p51_09` and `p51_11`): a new column there needs its own grant to `cs_support`.
- Intake's parts (ADR 0033 · 31 to 38): `hook/` (`POST /v1/hooks/mail-routing`, the edge's signature, per-recipient and per-workspace limits, the message row, the `gate` job); `gate/` (the `gate` job: bounded MIME parsing in a thread, authentication by `auth_results.py`'s RFC 8601 reader with DMARC aligned to the From domain, masking by `masking.py`, attachments typed and scanned, holds, `notify` and `agent` jobs); `quarantine/` (F7; release refused for infected or never-scanned mail, `quarantine/scanned.py`); `rules/` (J10's sender allow-list and file rules); `sources/` and `mailboxes/` (J7, E3, E4; `people.py` names a person who left "Former member"); `upload/` (`POST /files`, the object stored before the idempotent transaction, hourly limits in `upload/limits.py`). `macros.py` and `zip_structure.py` back `detect()`; `names.py` and `untrusted.py` share one hidden-character rule (`untrusted.is_hidden`). The edge itself is `apps/mail-edge`.
- `modules/normalisation/` (ADR 0035): the `load` job (parse in a thread, then one all-or-nothing transaction under the workspace's advisory lock), `rollup`, `map_recompute`, `source_test`, `topology_import`; reading in `reading/` (CSV, and XLSX through openpyxl with defusedxml and zip limits in `reading/workbook.py`), vendor packs in `packs/`, J8's map rules in `mapping.py`, the types shared between its parts in `staging.py` (orchestrator only). Its published surface is `service.py`; later modules import nothing else from it. Intake's load hand-over is `modules/intake/loads.py` (`begin_load`, `settle_file(session, file_id, FileOutcome)`, `set_file_job`). `core/zones.py` gives the zone in force on a day; `core/workspace_basics.py` gives the zone, health threshold and stale hours through the definer `core.current_workspace_basics()` (`p52_09`), because the `workspace_read` policy hides `core.workspace` from jobs, which have no user: any job-side read of `core.workspace` must use a definer. Workers claim only registered kinds, so jobs enqueued for a later batch's kind wait in the queue.
- `modules/analysis/` (ADR 0036): the `analyse` job (`{load_id}` hands a load over and makes its queued runs; `{run_id}` runs one), the engine in `engine/` (thresholds in `engine/constants.py`), the steps in `pipeline/`, writes in `store/`, the starting causes and signatures in `catalogue/` (`ensure_catalogue`), the runs API in `runs/` and the results API in `results/`; its published surface is `service.py`. Normalisation publishes baselines, the cell series, fact IDs, fact sources and KPI impacts to it, with the shared types in `modules/normalisation/analysis_types.py` (orchestrator only); normalisation reads a load's run through analysis's published view `analysis.load_run`, never its tables. A composed read uses `core/composed_parts.compose_part` (2 s per part, `unavailable` with the `trace_id`). `FieldError.code` carries the contract's `FieldErrorCode` and is left out of the body when unset.
- `core/events/`: `append_event` is the only outbox writer (types in `registry.py`); the broadcaster starts with the app and serves `GET /v1/workspaces/{ws}/events`. `core/idempotency/`: routes that create or send declare `Depends(request_key)` and run their work through `run_once`. `core/etags.py`: `etag`, `Depends(if_match)` and the 412 and 428 helpers (ADR 0031, part b). `core/error_containment.py` is the outermost layer that keeps an already answered error from reaching Uvicorn, and `core/server_logs.py` filters Uvicorn's and asyncio's loggers so no exception text, traceback or query string is written (ADR 0031, security fixes).
- `migrations/`: Alembic (configured in `pyproject.toml`), run online as `cs_migrator`, which sets the role `cs_owner`. SQL only, short files, each with a downgrade. No migration names a password or a login.
- Tests live in `src/cellscribe/tests`. Tests that need containers carry `@pytest.mark.integration`; the stop hook skips them. `tests/integration/` starts the pinned image of `infra/compose.yaml` and removes it itself; `test_isolation.py` finds every table with `workspace_id` on its own.

## Commands

Run from `apps/api`:

```
uv sync                                     install the locked versions
uv run ruff check .                         lint
uv run ruff format --check .                format check
uv run mypy .                               types, strict
uv run pytest -q -m "not integration"       unit tests, as the stop hook runs them
uv run pytest -q -m integration             database tests, in throwaway containers (needs Docker)
CELLSCRIBE_ENVIRONMENT=development CELLSCRIBE_API_DOCS=true \
  uv run uvicorn --factory cellscribe.main:create_app --app-dir src --host 127.0.0.1 --port 8000 \
  --no-server-header --no-proxy-headers
```

The job worker and the scheduler (ADR 0031) run as their own processes and stop on SIGTERM:

```
PYTHONPATH=src uv run python -m cellscribe.worker       tenant jobs as cs_app, platform jobs as cs_scheduler
PYTHONPATH=src uv run python -m cellscribe.scheduler    one copy holds the advisory lock and enqueues what is due
```

They need the database variables (the app and scheduler passwords), the three `CELLSCRIBE_STORAGE_*` variables and, for the worker, the three `CELLSCRIBE_SCANNER_*` variables (clamd's host, port and a time limit above 25 s) and the two `CELLSCRIBE_GATE_*` limits; the API needs the storage variables too, for the signed-link route `/signed-files`, the seven `CELLSCRIBE_HOOK_*` variables and the two `CELLSCRIBE_UPLOAD_*` limits (it refuses to start without the upload limits).

Starting the API also needs the database variables and the `CELLSCRIBE_OIDC_*` and `CELLSCRIBE_TRUSTED_FORWARDERS` variables named in `infra/env.example` (values for development are in ADR 0030). `--no-proxy-headers` keeps the peer address, which the trace-ID check relies on.

The database is prepared in two steps, with the variables of `infra/env.example` exported. First the bootstrap, run once per database by its owner (the compose superuser in development): it creates the six roles and the `cs_migrator` login, sets the login passwords and each login's idle-in-transaction and transaction timeouts (ADR 0030, part 2b), revokes PUBLIC's CONNECT and TEMPORARY on the database (each login keeps its own CONNECT), and creates the `vector` extension. Then the migrations:

```
PYTHONPATH=src uv run python -m cellscribe.core.db.bootstrap
uv run alembic upgrade head
```

The development seed (ADR 0032) loads the web fixtures' organisation, workspaces, people, memberships, pending invitations and F4's jobs from `infra/seed/cellscribe-seed.json`, which `pnpm run seed:export` writes in `apps/web` (`seed:check` fails on drift). Run it after the bootstrap and the migrations, with the same variables plus `CELLSCRIBE_OIDC_ISSUER`; it refuses unless `CELLSCRIBE_ENVIRONMENT` is `development` or `test`, a second run adds nothing, and times move to today unless `--literal`:

```
PYTHONPATH=src uv run python -m cellscribe.seed [--literal] [--file path]
```

The API refuses to start without `CELLSCRIBE_ENVIRONMENT`, and serves `/docs` only when `CELLSCRIBE_API_DOCS` is `true`.

The local services are in `infra/compose.yaml`; the variables they need are named in `infra/env.example`. To run them, copy that file to `infra/.env`, fill in the four credentials, then from the repository root:

```
docker compose -f infra/compose.yaml up -d --wait
docker compose -f infra/compose.yaml down
```

ClamAV runs under the compose profile `scan` (`--profile scan`), on `127.0.0.1:3310`, with `infra/clamav/clamd.conf`. Without it, uploaded files wait at `waiting_for_scan` and fail after 24 hours. The integration test of the real image runs only when the pinned image is present locally; no test pulls it.
