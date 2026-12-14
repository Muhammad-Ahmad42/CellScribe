# Batch 4.4 report · jobs, storage, the event stream, idempotency and ETags · 11 Dec 2026

**Built, checked and reviewed.** Nothing is committed. Following your instruction of 10 Dec 2026 to work on auto, batch 4.5 starts now without waiting. Every decision below is built as recommended and can still be changed.

## 1. What was done

- **Job runtime** (`apps/api/src/cellscribe/core/jobs/`, `python -m cellscribe.worker`): a registry of job kinds, a claim loop on two logins (`cs_app` for workspace jobs, `cs_scheduler` for platform jobs), short transactions, a heartbeat that cancels a handler whose lock is gone, a time limit per kind, and a graceful stop that hands the job back. A failure is stored as a code, a trace ID and the error's class, never its message.
- **Scheduler** (`python -m cellscribe.scheduler`): one copy holds an advisory lock and enqueues what is due every 20 s, with a dedupe key per kind and period. Nightly: partitions, prunes, purges, a check of every audit chain, and the daily digest.
- **F4's jobs API** (`core/queue/`): the list, the summary and retry, with capabilities, a checked cursor, and no internal text sent.
- **File storage** (`integrations/storage/`):
  - keys that always start with the workspace or `platform`;
  - a local-disk driver whose writes are write-once and atomic;
  - signed links valid for 10 minutes, served by `/signed-files`. Every refusal there is the same 404.
- **Live event stream** (`core/events/`, `GET /v1/workspaces/{ws}/events`):
  - one outbox writer, and a database trigger that notifies on commit;
  - one broadcaster per API process, which reads under each workspace's row-level security;
  - replay from the last event ID within 5 minutes, otherwise a `reset` event;
  - per-person events, membership re-checked, and the stream closes when the token expires;
  - 5 streams per person;
  - `job.progress` events from the worker.
- **Idempotency** (`core/idempotency/`): a key belongs to one person in one workspace. The request's method, path, query and body are hashed, only successful answers are stored, and a repeat is answered from the store. F4's retry uses it.
- **ETags** (`core/etags.py`): strong tags, `If-Match` read as one tag, a list or `*`, 428 when absent and 412 when stale. Resources adopt it with their modules.
- **Carried items done:**
  - B94: an unexpected error is logged with its trace ID and no text.
  - B99: the organisation email state, the notification prune and the 90-day purges.
  - B103: the first admin's invitation token.
  - B104: the audit anchor, read back after the review.
  - B106, operator part: `operator:<name>` on the platform chain only.
  - B114: `user_id_for_subject` reads before it writes.
- **Contract** (`packages/contracts`): `job` is now a live-event resource type. All 81 operations that take `Idempotency-Key` document the 422 for a reused key. The types were regenerated.
- **Security review:** it failed first with 2 medium and 8 low findings. All are fixed in 4.4 except one low finding, which is carried as B122 (`reviews/4.4/security.md`).

## 2. Evidence

- `apps/api`:
  - ruff and format are clean (273 files) and strict mypy is clean (272 files).
  - **226 unit and 228 database tests pass, 0 fail.** These include every migration applying and rolling back.
  - The new tests cover the reviewer's probes: the owner's cut tail, Uvicorn serving a failing route without leaking its text, the broadcaster recovering, a squatted scheduler lock, odd expiry values, deep and oversized bodies, and oversized ETags.
- `packages/contracts`: 154 tests pass (148 before) and Redocly lint is clean. `apps/web` still type-checks against the new types.
- Rule checks: 8347 files, 0 problems.
- No browser or live-stack run in this batch. The reviewer served the API under Uvicorn on random ports against throwaway databases, and tore everything down.
- Records:
  - ADR 0031: part a, part b and the security fixes.
  - `reviews/4.4/security.md`.
  - The backlog: B94 and B99 done; B103, B104 and B114 done; B106's operator part done; B122 to B128 new.

## 3. Decisions (built as recommended; say if you want one changed)

| Decision | Options | Built |
| --- | --- | --- |
| Where the signed-link route lives (the contract has no link path) | (a) `/signed-files` outside `/v1` and the contract; (b) the contract keeper adds a path | (a); revisit with uploads (5.1) |
| Audit checks of workspace chains | (a) platform jobs under `cs_scheduler` for all three chain kinds; (b) tenant jobs for workspace chains | (a) |
| Code home of the runner and scheduler | (a) `core/jobs/`, with `workers/` for module worker groups later; (b) `workers/` now | (a) |
| Worker groups (data, AI, delivery) | (a) a kind filter when the modules arrive; (b) now | (a) |
| The daily digest | (a) storage now, emailed with 5.6 if N19 is approved; (b) storage only | (a), and now read back each night |
| The S3-compatible driver | (a) the deployment batch, with a maintained client; (b) now, hand-written | (a), B120 |
| `job` as an event resource type | (a) `job` now, mapped to its run, file or load once the resolvers exist; (b) resolvers first | (a) |
| The reused-key 422 | (a) one shared response on every keyed operation; (b) leave it to 07 | (a), 81 operations |
| Close `resource_type` into an enum | (a) keep an open string with documented values; (b) an enum once the contract, the registry and the mocks agree | (a) |
| Stream limit | (a) per API process; (b) counted in the database | (a) while there is one process (B126) |
| Uvicorn's graceful shutdown with open streams | (a) `--timeout-graceful-shutdown` in the deployment batch; (b) close streams on a signal now | (a) (B126) |
| A body over 1 MiB on a keyed route | (a) 422 `/problems/validation` with pointer `/`; (b) a new general 413 in the contract | (a); the contract's 413s are upload-only |
| Values (ADR 0031) | 15 min handler limit, 25 s stop grace, 2 s idle poll, 20 s tick, nightly hours 00:05 to 03:00 UTC, 10,000 rows a prune call, 90-day purges, `<xact_id>:<id>` event IDs, 2 s poll fallback, 5 s listener retry, 100 messages a stream, `retry: 3000`, `Idempotent-Replayed: true` | Kept |

## 4. Problems found in the sources or the reference

- The contract has no path that serves a signed link (`files.yaml` covers upload and status only).
- 07 §2 says the scheduler uses the `cs_app` pool for per-workspace work. Workspace audit checks run as platform jobs instead (decision 2 above).
- 07 §5 says a key is reused when the body differs. The API also compares the method, path and query, and the contract now says so.
- `paths/audit-verify.yaml` names an `audit_chain` resource that nothing else lists. The API's registry lacks the contract's V1 `knowledge_document`. The API sends a replay header and an in-flight 503 that the contract does not document (B123).
- Four web mocks use values the contract does not: the reused-key error, `source_test`, `agent_run`, and string versions on job events (B124).
- 4.4's own records said the digest finds a cut tail. That was only true while the owner left the anchor alone, and it is fixed (M1). A cut made after the last digest, or by someone who also controls storage, needs B125.

## 5. Next step

**Batch 4.5**, starting now: seed data that the API and the frontend fixtures share, on the fixtures' clock (10b §1). Sonnet builds it and Opus reviews it. About half a day. It ends Phase 4.

## 6. Files created or changed

- `apps/api/src/cellscribe/`:
  - `core/jobs/` (14 files), `core/queue/` (5), `core/events/` (12), `core/idempotency/` (4), `integrations/storage/` (8);
  - `core/etags.py`, `core/operator.py`, `core/error_containment.py`, `core/server_logs.py`, `worker.py`, `scheduler.py`;
  - changed: `main.py`, `core/problems.py`, `core/error_handlers.py`, `core/logs.py`, `core/identity/claims.py`, `core/identity/verify.py`;
  - migrations `p44_01` to `p44_13`;
  - tests: unit `test_storage`, `test_job_rules`, `test_events`, `test_request_rules`, `test_server_logs` with `server_probe`; integration `test_job_runtime`, `test_scheduler`, `test_retention_kinds`, `test_audit_anchor`, `test_audit_digest`, `test_platform_functions`, `test_jobs_api`, `test_processes`, `test_broadcaster`, `test_broadcaster_recovery`, `test_event_stream`, `test_idempotency`, `test_job_progress`, `test_version_guard`, `job_tools`, `event_tools`.
- `apps/api/CLAUDE.md` (the worker and scheduler commands, the new layout lines).
- `infra/env.example` (`CELLSCRIBE_STORAGE_DRIVER`, `CELLSCRIBE_STORAGE_ROOT`, `CELLSCRIBE_STORAGE_SIGNING_KEY`).
- `packages/contracts/`:
  - `openapi/responses.yaml` and five other response files, `parameters.yaml`;
  - `schemas/live-event.yaml`, `live-event-type.yaml`, `job-ref.yaml`;
  - `paths/events.yaml` and the 73 path files with one 422 line each;
  - new `examples/idempotency-key-reused.yaml` and `test/keys-and-events.test.ts`;
  - `generated/schema.ts`, regenerated.
- `docs/implementation/`: ADR 0031, `reviews/4.4/`, `backlog.md`, `PROGRESS.md`.
- Removed: `apps/api/src/cellscribe/integrations/.gitkeep`.

## Models used

| Work | Model | Reviewed by |
| --- | --- | --- |
| Part a, part b and the security fixes | Opus 5.5 (`backend-builder`, three runs) | Main thread read the code and reran every check; security review |
| Contract additions | Opus 5.5 (`api-contract-keeper`) | Main thread reran the contract tests |
| Security review | Opus 5.5 (`security-reviewer`) | Main thread checked the findings against the code |
| Orchestration, records, this report | Opus 5.5 (main thread) | Checks rerun |

No Fable consultation.

## Tool directives used

| File | Line | Directive | Why there was no clean fix |
| --- | --- | --- | --- |
| `apps/api/src/cellscribe/tests/integration/test_processes.py` | 35 | `# noqa: S603` | The test starts the worker as a subprocess with a fixed argument list and no shell; ruff flags every subprocess call |

The other two listed directives were already there (`apps/web/src/lib/store/lint-rules.test.ts:1`, `infra/postgres/initdb/10-keycloak.sh:1`).
