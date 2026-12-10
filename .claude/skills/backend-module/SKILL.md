---
name: backend-module
description: How to build a CellScribe API module, covering the module layout, migrations, row-level security, audit, jobs and tests. Use when building or changing anything under apps/api.
---

# Building an API module

Modules live in `apps/api/src/cellscribe/modules/<module>/`: intake, normalisation, analysis, ai, agent, workflow, delivery, field, commercial, admin. Shared code is in `core/`.

## Layout

| File | Holds |
| --- | --- |
| `router.py` | HTTP only: parse, call the service, return. FastAPI `summary` and `description` in place of docstrings |
| `service.py` | The rules. The only entry point other modules may call |
| `repository.py` | Database access for this module's schema |
| `models.py` | SQLAlchemy 2 models |
| `schemas.py` | Pydantic v2 request and response models, matching the contract |
| `jobs.py` | Background jobs this module owns |

Layering is router → service → repository. A module writes only its own schema. It never reads or writes another module's tables; it calls that module's service.

## Steps

1. **Read** the module's entry in the build plan, `04-data-model.md`, and its endpoints in `packages/contracts`.
2. **Migration** with Alembic. Write expand-then-contract changes so old and new code can run side by side. Migrations run as the owner role; the application role cannot bypass row-level security.
3. **Row-level security** on every table that has `workspace_id`: enable it, force it, and add the tenant policy that compares `workspace_id` with the current workspace setting. Partitioned tables carry the policy on the parent.
4. **Tenancy in code.** The API sets the workspace once per transaction from the verified token, never from request input. With no setting, every query returns nothing.
5. **Keys.** UUIDv7 made by the application. Fact tables use the compact cell and KPI slot keys.
6. **Repository, service, router**, in that order, typed end to end with no `Any` shortcuts.
7. **Jobs.** Work that crosses modules, or takes long, is a job row written in the same transaction as the data that caused it. Jobs are claimed with `FOR UPDATE SKIP LOCKED`, carry a dedupe key, retry three times, then go to the dead-letter state with an alert.
8. **Audit.** Every state change, tool call, model call, approval and admin action writes an append-only audit event. The application role can only insert and select.
9. **Errors.** One format: problem+json with `type`, `title`, `status`, `detail`, `instance`, a `trace_id`, and `errors[]` for bad input.
10. **Long work** returns `202 Accepted` with a job link; progress goes out over Server-Sent Events.
11. **Tests** with pytest and Testcontainers:
    - unit tests for the service rules;
    - repository tests against a real PostgreSQL;
    - a cross-workspace test for every new table: with another workspace set, no row is visible and no write is accepted;
    - contract tests with Schemathesis;
    - a migration dry run.

## Rules for AI and the agent

- Code computes every number. The model only words it.
- A note is built from a facts packet with a fixed template. The number checker compares every figure with the facts; after two failures the fixed fallback sentence is used.
- The email gate runs in code before any model sees an email. Email text reaches a model only as quoted data.
- Tools take IDs and enums. Recipients are recipient-list IDs, never addresses.
- Release rules: routine internal replies go out on their own; external replies, complaints, P1 tickets and changes wait for a named approver.

## Code rules

No comments except one closing line per file, no docstrings, files under 200 lines, functions under 40, snake_case. Ruff and the type checker pass. No dependency is added without asking.

## Done when

The migration applies and rolls back, every endpoint passes its contract test, the cross-workspace tests pass, audit events are written, and the report from the `batch-report` skill is complete.
