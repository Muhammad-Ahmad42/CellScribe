# Batch 4.1 report · API skeleton and local services · 8 Dec 2026

**Done, waiting for your acceptance.** The four services start and report healthy (checked on 9 Dec 2026). Nothing is committed.

## 1. What was done

- `apps/api`: a uv project on Python 3.12 with an app factory, settings, `GET /healthz`, one error format (problem+json) and tests.
- `infra/`: Docker Compose with PostgreSQL 18 and pgvector, Keycloak, Mailpit and the Caddy proxy, each pinned and with a health check.
- ADR 0027 records the versions, digests, licences and choices. `apps/api/CLAUDE.md` written.
- Security review done and its blocking finding fixed (`security.md`).

## 2. Evidence

- `ruff check`, `ruff format --check`, `mypy` (strict): pass.
- Tests: 16 passed, 0 failed.
- Rule checks: 8065 files, 0 problems.
- The API started, answered `/healthz` and gave the agreed error for an unknown path; it refuses to start with no environment set.
- **`docker compose up --wait`** on a throwaway copy (random passwords, removed afterwards, nothing left behind): PostgreSQL, Keycloak, Mailpit and the proxy all healthy.
- PostgreSQL 18.7 with pgvector 0.8.7; its data sits under `/var/lib/postgresql` as mounted.
- Only 127.0.0.1 ports are open: 55440, 8180, 1025, 8025, 8088.
- Through the proxy, six forged headers never reached the web app; an unknown host name got 421; `/proxy-health` got 200.
- Log of the run: `/tmp/claude-1000/s/484919492557/scratchpad/stack-check/result.log` (temporary).

## 3. Decisions needed

None. P276 to P279 were accepted as recommended on 8 Dec 2026 (`02d-decisions-phase-3-end.md`, section 23). P278 is built: the proxy shares the machine's network, and `pnpm run dev` listens on 127.0.0.1:3100. This change is not yet proven by running it.

## 4. Problems found

- `apps/web/CLAUDE.md` was never written, though the master prompt asks Phase 2 to add it (B96).
- Another project's PostgreSQL holds port 55432 on this machine, so CellScribe's database is on 55440.

## 5. Proposed next step

Batch 4.2: the database schema and migrations, the database roles, forced row-level security with the tenant policy, and the audit chain (2 to 3 days). It also carries P276 (CI job for the API), P279 (the error type into the contract) and B92 (the API connects as an ordinary database role). Not started.

## 6. Files created or changed

- `apps/api/`: `pyproject.toml`, `uv.lock`, `.python-version`, `CLAUDE.md`, `src/cellscribe/` (`main.py`, `core/`, `tests/`)
- `infra/`: `compose.yaml`, `proxy/Caddyfile`, `env.example`
- `.gitignore`, `apps/web/package.json` (the dev server's address and port)
- `docs/implementation/`: ADR 0027 (and a pointer in ADR 0006), this folder, `02d`, `backlog.md`, `PROGRESS.md`
- Removed: three `.gitkeep` placeholders

## Models used

| Work | Model | Reviewed by |
| --- | --- | --- |
| The build | Opus 5.5 (`backend-builder`) | Main thread, security review |
| Security review | Opus 5.5 | Main thread |
| Review fixes and records | Sonnet 5.5 (main thread) | Checks rerun |

The main thread ran on Sonnet 5.5, not the Opus 5.5 the project rules name.

## Tool directives used

None.
