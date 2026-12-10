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

Starting the API also needs the database variables and the `CELLSCRIBE_OIDC_*` and `CELLSCRIBE_TRUSTED_FORWARDERS` variables named in `infra/env.example` (values for development are in ADR 0030). `--no-proxy-headers` keeps the peer address, which the trace-ID check relies on.

The database is prepared in two steps, with the variables of `infra/env.example` exported. First the bootstrap, run once per database by its owner (the compose superuser in development): it creates the six roles and the `cs_migrator` login, sets the login passwords and each login's idle-in-transaction and transaction timeouts (ADR 0030, part 2b), and creates the `vector` extension. Then the migrations:

```
PYTHONPATH=src uv run python -m cellscribe.core.db.bootstrap
uv run alembic upgrade head
```

The API refuses to start without `CELLSCRIBE_ENVIRONMENT`, and serves `/docs` only when `CELLSCRIBE_API_DOCS` is `true`.

The local services are in `infra/compose.yaml`; the variables they need are named in `infra/env.example`. To run them, copy that file to `infra/.env`, fill in the four credentials, then from the repository root:

```
docker compose -f infra/compose.yaml up -d --wait
docker compose -f infra/compose.yaml down
```
