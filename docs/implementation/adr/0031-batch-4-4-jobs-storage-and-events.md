# ADR 0031 · Jobs, the scheduler, storage and events (batch 4.4)

- **Status:** proposed with the batch 4.4 report, 11 Dec 2026 (`reviews/4.4/report.md`). Built on auto at the user's instruction of 10 Dec 2026, so every choice below is the recommended option, recorded as proposed. Part b (the event stream, idempotency, ETags, B94) and the security fixes have their own sections.
- **Scope of part a:** the job runtime and `python -m cellscribe.worker`; the scheduler, `python -m cellscribe.scheduler`; F4's jobs API in `core/`; the storage interface with signed links; B99, B103, B104, B106 (operator part) and B114.
- **Packages:** none added. Everything uses the standard library, SQLAlchemy, psycopg and FastAPI already pinned.

## Context

07 §7 and 07b §3 set the job queue's functions, which batch 4.2 built (`mvp2_02` to `mvp2_04`, `p3_06`). ADR 0028 left for 4.4: a step setter, the prunes, the filtered page of `core.job_status`, the organisation email's state, the notification prune, the 90-day purges, the first admin's token, the audit anchor and digest, and the operator actor. 07 §12 asks for one storage interface with keys that start with the workspace and links that expire after 10 minutes. The contract (`jobs.yaml`, `jobs-summary.yaml`, `job-retry.yaml`) fixes F4's three paths. The contract's `files.yaml` and `file.yaml` define the upload and its status only: **no path serves a signed link**.

## Decisions

### Job runtime (`core/jobs/`)

1. **Registry.** A module registers `JobKind(name, scope, handler, label, release, timeout_seconds, steps)`. `scope` is `workspace` or `platform`; a worker claims only the kinds of its scope whose release is in the current tier. The attempt limit is 3 for `send` and 5 for every other kind, the same rule `core.insert_job` applies (a unit test pins both). Labels and step texts are the display text F4 shows; an unknown kind shows "Background job".
2. **One claim, one handler, short transactions.** The claim, each step change, each heartbeat and the finish each run in their own transaction through `open_transaction`; a handler opens its own transactions with `JobContext.transaction()`, which sets the job's workspace and no user. No transaction is held across a handler's slow call.
3. **Two pools.** `python -m cellscribe.worker` runs a workspace worker on the `cs_app` pool and a platform worker on a `cs_scheduler` pool, the logins `core.claim_job` already tells apart (`session_user` in `cs_scheduler` claims only jobs with no workspace). Both logins pass the start-up login check of ADR 0030.
4. **Heartbeat and time limit.** A heartbeat every 30 s; a heartbeat that finds the lock gone cancels the handler and nothing is finished. Each kind has a time limit (15 minutes by default, 1 s to 1 h); past it the attempt fails as `timed_out`.
5. **Graceful stop.** SIGTERM or SIGINT sets a stop event: no new claim, the running handler gets 25 s, then it is cancelled and the job handed back by the new `core.release_job`, which gives the attempt back (`attempts - 1`) and makes the job due at once.
6. **Errors without tenant text.** A failed attempt records `step_error trace=<32 hex> error=<exception class>` (or `timed_out …`) in `last_error`, and logs the job ID, kind, workspace, class and trace at warning level. The exception's message is never stored or logged. F4 reads only a code and the trace from it.
7. **New functions** (`p44_01`, `p44_02`): `core.set_job_step(id, worker, token, step)` (a snake_case code; it also counts as a heartbeat) and `core.release_job(id, worker, token)`, both for `cs_app` and `cs_scheduler`; `core.job_page(state, after_rank, after_id, limit)` and `core.job_counts()` for `cs_app`, over an internal `core.open_jobs()` that reads the current workspace's open jobs and returns status columns, a failure code (`timed_out` when the last attempt timed out or the sweep found the lock dead, else `attempts_exhausted`) and the trace.

### Scheduler

8. **One copy.** `python -m cellscribe.scheduler` holds `pg_try_advisory_lock(4400440044)` on its own autocommit session connection; a second copy logs "waiting" and tries again every 10 s. The holder runs `SELECT 1` before each tick, so a lost connection drops the lock and the other copy takes over.
9. **Ticks only enqueue**, every 20 s, through `core.enqueue_platform_job` with one dedupe key per kind and period (`job_sweep:2026-12-10T10:31`, `prune:2026-12-10`), so a repeated tick writes nothing.
10. **Fan-out per chain.** `audit_verify` is one platform job per chain and night: each workspace (`core.workspace_ids_for_platform`), each organisation (new `core.organisation_ids_for_platform`, `cs_scheduler` only) and the platform chain. Payloads hold the chain kind and its ID only.

### Jobs API (`core/queue/`)

11. `GET /v1/workspaces/{ws}/jobs`, `GET …/jobs/summary` and `POST …/jobs/{jobId}/retry`, declared with `require(jobs.read)` and `require(jobs.retry)`. The list orders failed, running, waiting, each oldest first (by ID), 50 a page by default, 1 to 200; the cursor is base64url JSON of `{rank, id}`, checked before any query (422 with pointer `/cursor`). A failed job carries `allowed_actions: [retry]` for a caller with `jobs.retry`, otherwise a `withheld_actions` entry `missing_capability` with the roles. `last_error` and `kind` are never sent.
12. **Retry.** `core.job_status` first: no row is 404 (another workspace's job included); a job that is not `failed` is 409 `/problems/job-not-failed`; then `core.retry_job` (counted and audited as `job.retried`) and a `job.progress` outbox row in the same transaction, answered 202 with the job as it now stands. `Idempotency-Key` is required, as the contract says, and stored by 4.4b.

### Storage (`integrations/storage/`)

13. **Keys.** `workspace_key(workspace_id, *parts)` and `platform_key(*parts)` are the only builders; `StorageKey` refuses any value whose first segment is not a lower-case workspace UUID or `platform`, and any part outside `[A-Za-z0-9][A-Za-z0-9._-]{0,127}` or holding `..`. Keys are at most 1,024 characters.
14. **Local-disk driver** for development and tests: every path is resolved and must stay below the root; writes go to a temporary file in the same folder, then a hard link (write-once by default) or a replace (`overwrite=True`). **The S3-compatible driver is deferred to the deployment batch**: it would need SigV4 signing written by hand or a new package.
15. **Signed links.** HMAC-SHA256 with `CELLSCRIBE_STORAGE_SIGNING_KEY` over a context string, the purpose (`download` or `inline`), the key and the expiry; valid 10 minutes; compared with `hmac.compare_digest`; an expiry more than 10 minutes ahead is refused too.
16. **Serving route outside `/v1`.** The contract defines no link path, so `GET /signed-files?key=&expires=&purpose=&sig=` sits outside `/v1` and the contract, like `/healthz`. It needs no session, answers the same 404 for a tampered, expired or missing link, and sends a type from an allow-list (anything else `application/octet-stream`), `Content-Disposition` with an ASCII fallback and an RFC 5987 name (inline only for PNG, JPEG and PDF), `Cache-Control: private, no-store`, `Content-Security-Policy: default-src 'none'; sandbox`, `nosniff` and `no-referrer`.

### B104 · audit anchor

17. **`audit.verified_position`** (`kind`, `scope`, `seq`, `hash`, `verified_at`): forced row-level security with no policy, written only by `cs_definer`; the owner's DELETE and TRUNCATE are revoked, as on `audit.chain_head`. A separate table, because the chain head is what an attacker moves; the position is what the last good check saw.
18. **`audit.verify_and_anchor(kind, scope, expected_seq, expected_hash)`** (`cs_scheduler` only; the two-argument form of `p44_08` was replaced by `p44_12`) walks the whole chain from its start with internal walkers built from the `p3_15` template (`audit.walk_event_chain`, `audit.walk_org_chain`; the platform chain uses `audit.verify_platform_chain`). Beyond the walk's `missing`, `link`, `hash` and `head` faults it reports `behind` (the head is below the last verified position: a cut tail) and `rewritten` (the row at the last verified position no longer has its hash). Before the check the `audit_verify` job reads the latest digest in storage (decision 19; today's, else the most recent of the last 35 days), checks the digest's own SHA-256 in constant time and passes that chain's seq and hash; the function then also reports `behind` when the head is below the digest's seq and `rewritten` when the row at that seq no longer has the digest's hash, so an owner who cuts a tail and moves both `audit.chain_head` and `audit.verified_position` back is still caught. A chain absent from the digest (new since) and a check with no digest yet run as before; a damaged digest is logged at error level and the chain is checked without it. Only a clean check moves the position. The result is written on the checked chain as `audit.verified` or `audit.verify_failed`, so J14 shows the last check; the `audit_verify` handler logs a failure at error level.
19. **Daily digest** (`audit_digest`, a platform kind): every chain head (kind, scope, seq, hash, time) from `audit.chain_heads()`, the previous day's digest hash, and the digest's own SHA-256 over canonical JSON, written once to `platform/audit-digests/<day>.json` in storage, where no database role can write. The digest is read back by every chain check (decision 18). The job logs at error level when the previous day's digest is missing while earlier ones exist (not on the very first digest) or is damaged. **Not caught:** a tail cut of rows written after the last digest (inherent: the next digest records the shorter chain), and a cut by someone who also controls storage and rewrites the digests. Signing the digest or emailing it out of reach (07 §9, N19) is carried.

### B103, B106, B99, B114

20. **B103.** `core.first_admin_token(invitation_id) → text`, `cs_scheduler` only: only an `organisation_admin` invitation with `invited_by` NULL (made at provisioning), not accepted (`CS409 invitation-used`), not withdrawn (`CS404`), not expired (`CS410`); anything else is `CS404 invitation-invalid`. Each call replaces the stored hash and returns the raw token once; it writes `invitation.token_issued` on the platform chain and on the organisation chain, with the expiry and never the token. The expiry is not moved. The `send` job of 5.6 puts the token straight into the email.
21. **B106 (operator part).** The operator path (`core/operator.operator_transaction`) sets the transaction-local setting `cellscribe.operator` (not an `app.` setting, so the tenancy rule stands). `audit.session_actor(kind)` returns `operator:<name>` only when the chain is the platform chain, the session's login is a member of `cs_operator` and the name matches `^[a-z][a-z0-9._-]{0,62}$`; otherwise the user or `system`. `audit.check_link` now takes the chain kind and accepts exactly that actor (or an `agent:` actor, whose check stays for the agent batch). Any session can set a custom setting, which is why the login check is the guard; a function argument would have changed every operator function's signature.
22. **B99.** `delivery.mark_org_outbound(id, sent, provider_message_id, error_code)` for `cs_scheduler`: only organisation rows (no workspace) in `queued` or `sending`; the error is a snake_case code or `failed`, never provider text; the organisation chain gets `outbound.sent` or `outbound.failed`. The prunes and purges are platform functions with no arguments, each removing at most 10,000 rows a call and writing one `retention.pruned` or `retention.purged` platform event when it removed any: `core.prune_jobs` (done or failed over 30 days), `core.prune_idempotency` (24 hours), `core.prune_rate_limits` (windows over a day), `delivery.prune_notifications` (30 days), `core.purge_model_call_text` (prompt and output text over 90 days, `text_removed_at` set) and `intake.purge_rejects` (90 days). The handlers call each until a call returns fewer than 10,000. `core.purge_model_call_text` lives in `core` because `cs_definer` has no CREATE on `ai`.
23. **B114.** `core.user_id_for_subject` reads the row first and returns its ID when the email and the verified mark are unchanged; otherwise it inserts or updates as before, the update guarded by `IS DISTINCT FROM`.

## Values picked (proposed)

| Value | Picked | Options | Recommendation |
| --- | --- | --- | --- |
| Default handler time limit | 15 minutes, per kind 1 s to 1 h | 5, 15 or 60 minutes | 15; long kinds set their own |
| Grace on SIGTERM | 25 s, then release | 10 s; 25 s; wait for the handler | 25 s, under the usual 30 s container stop |
| Worker poll when idle | 2 s | 1, 2, 5 s; `LISTEN` | 2 s now; `LISTEN` with 4.4b's notify if needed |
| Scheduler tick and wait | 20 s and 10 s | 10 to 60 s | 20 s and 10 s |
| Daily hours (UTC) | partitions 00:05, prune 01:00, purge 01:30, audit checks 02:00, digest 03:00 | any quiet hour | as picked |
| Rate-limit counters kept | 1 day | 1 hour; 1 day | 1 day, until the tiers' windows are set |
| Batch per prune call | 10,000 rows | 1,000; 10,000; no limit | 10,000 |
| Purge age | 90 days, fixed | fixed; per workspace | fixed until U12's retention settings exist |
| Signed link refusal | 404 for every failure | 403 / 410 per reason; 404 for all | 404, no oracle |
| Digest key | `platform/audit-digests/<day>.json`, write-once | per chain; one file | one file per day |

## For the user

| # | Question | Options | Recommendation |
| --- | --- | --- | --- |
| 1 | Where the signed-link route lives, since the contract has no path | (a) `/signed-files` outside `/v1` and the contract, as built; (b) the contract keeper adds a path | (a); revisit with the upload batch (5.1) |
| 2 | Per-workspace audit checks run as platform jobs under `cs_scheduler` rather than as tenant jobs under `cs_app` (07 §2 says the scheduler uses the `cs_app` pool for per-workspace work) | (a) platform jobs and one definer for all three chain kinds, as built; (b) tenant jobs for workspace chains and platform jobs for the other two | (a): one path, and organisation chains cannot be checked without an admin anyway |
| 3 | Code home: 07 §2 names `workers/` for the job runner and scheduler; the brief named `core/jobs/` and `cellscribe.worker` | (a) keep `core/jobs/`, with `workers/` for the module worker groups later; (b) move to `workers/` | (a) |
| 4 | One worker process claims every registered kind of its scope; 07 §2 plans worker groups (data, AI, delivery) | (a) add a kind filter when the modules arrive; (b) now | (a) |
| 5 | The digest goes to storage only; 07 §9 also proposes emailing it to the workspace admin (N19) | (a) storage now, email with 5.6 if approved; (b) storage only | (a) |
| 6 | The S3-compatible driver | (a) deployment batch, choosing then between a package and hand-written SigV4; (b) now, hand-written | (a) |

## Environment variables (names in `infra/env.example`)

| Variable | Meaning | Development value |
| --- | --- | --- |
| `CELLSCRIBE_STORAGE_DRIVER` | `local` (the only driver now) | `local` |
| `CELLSCRIBE_STORAGE_ROOT` | Absolute folder of the local driver | a folder outside the repository, such as `/var/lib/cellscribe/storage` |
| `CELLSCRIBE_STORAGE_SIGNING_KEY` | Link signing key, at least 32 characters | 64 random hex characters, made per machine |

The worker also reads `CELLSCRIBE_DATABASE_SCHEDULER_PASSWORD`, which already exists.

## Consequences

- Nine migrations, `p44_01` to `p44_09`, each with a downgrade; every step applies and rolls back in the dry run.
- `create_app()` with no arguments now loads storage settings too; tests that pass `Settings` get no storage unless they pass one, and `/signed-files` then answers 503.
- New platform functions widen `cs_scheduler`'s EXECUTE list; `cs_scheduler` gains USAGE on `intake`. `cs_definer` gains DELETE on `core.job`; SELECT and DELETE on `core.idempotency`, `core.rate_limit`, `delivery.notification`, `intake.reject`; SELECT and column UPDATE on `ai.model_call` and `delivery.outbound`.
- Module batches register their kinds, labels and steps in `core/jobs`; F4's `file` and `target` stay null until the per-kind resolvers arrive with intake and analysis, and `files_in_progress` stays empty until then.
- One tool directive: `# noqa: S603` in `tests/integration/test_processes.py`, starting the worker with a fixed argument list and no shell.

## Part b · events, idempotency, ETags and B94 (11 Dec 2026)

Built on auto like part a: every choice is the recommended option, recorded as proposed. No package added: the stream is Starlette's `StreamingResponse`, the listener psycopg's `notifies()`.

### Events (`core/events/`)

24. **Registry.** `EventType` holds exactly the contract's `LiveEventType` values except `reset`, which only the stream sends (a unit test compares them with `live-event-type.yaml`). Each type has a channel and the resource types it may name. `notification.created` and `notification.read` are the user channel; the rest are workspace-wide.
25. **One writer.** `append_event(session, OutboxEvent(type, resource_type, resource_id, version, user_id))` inserts into `core.event_outbox` in the caller's transaction under `core.current_workspace()`; `xact_id` keeps its `pg_current_xact_id()` default. It refuses a resource type the registry does not allow, a user on a workspace type or none on a user type, a negative version, and a resource ID that is not a short code (`[A-Za-z0-9][A-Za-z0-9._:-]{0,127}`), so no content can ride along. F4's retry now uses it.
26. **`job.progress` from the worker.** On claim (its own short transaction under the job's workspace, right after the claim commits, since the claim runs with no workspace), on each `set_step` (same transaction) and on finish or release (same transaction, now opened under the job's workspace). Platform jobs raise none, as the outbox needs a workspace. Resource type `job`, the job's ID, no version.
27. **Notify (`p44_10`).** An `AFTER INSERT` row trigger, `core.notify_event()`, sends `pg_notify('cellscribe_events', '<workspace_id>:<outbox id>')`. PostgreSQL delivers it on commit and drops it on rollback, and every writer, including any later definer function, is covered without remembering to notify.
28. **Broadcaster.** One per API process, started and stopped by the lifespan. A listener task holds its own autocommit psycopg connection outside the pool (the pool reset runs `UNLISTEN *`), reconnects after 5 s on loss and wakes every watched workspace when it reconnects. A reader task reads the woken workspaces at once and every watched workspace every 2 s as the fallback. Each workspace with an open stream has one cursor; reads run through `open_transaction` under that workspace, with 07 §8's query (rows past the cursor and below `pg_snapshot_xmin(pg_current_snapshot())`, ordered by `(xact_id, id)`, 500 a read), so a transaction that commits late with a lower ID is read when it commits. Rows fan out to that workspace's streams; a user-channel row only to its user.
29. **Back-pressure.** Each stream has a queue of 100 messages. A full queue ends that stream (`dropped`); the client reconnects and replays. The broadcaster never waits on a reader.
30. **Stream.** `GET /v1/workspaces/{ws}/events`, membership only through `workspace_context` (non-member 404): no capability, as the contract and the registry name none and an event carries no content. Messages are `id: <xact_id>:<id>` (the contract's example form) and one `data:` line, no `event:` line; a `retry: 3000` line first; a `: heartbeat` comment every 15 s; `Cache-Control: no-store` and `X-Accel-Buffering: no`. `Last-Event-ID`, or the `last_event_id` query for a new EventSource, is replayed when the named row still exists in this workspace and no row after it is older than 5 minutes; otherwise (unknown, malformed or too old) the stream sends `reset` with an empty `id:` line, which clears the browser's ID so the next reconnect starts fresh. The stream subscribes before it replays and drops any live row at or below what it has sent, so nothing falls between the replay and the live feed.
31. **Ending.** The membership is read again every 60 s and on every `membership.changed` in the workspace; the stream closes when it ended, and when the access token expires (`exp`, now kept on `IdentityClaims.expires_at`). Closing releases the subscription in the response's own `finally`, whether or not the body started.
32. **Per-person limit.** 5 open streams per person per API process; the sixth gets 429 `/problems/rate-limited` with `Retry-After: 30`.

### Idempotency (`core/idempotency/`, `p44_11`)

33. **Scope.** `p44_11` replaces the key's primary key `(workspace_id, key)` with `UNIQUE NULLS NOT DISTINCT (workspace_id, user_id, key)`, so a key is one person's in one workspace, and adds `headers jsonb`. Its downgrade empties the table first (stored answers last 24 hours anyway).
34. **Flow.** A route declares `Depends(request_key)`: the required `Idempotency-Key` header (1 to 255 characters; absent is 422 `/problems/validation`, as the contract's `ValidationFailed` says for a missing header) and SHA-256 over the method, path, query and the body (JSON canonicalised; the body is never stored). The service calls `run_once(context, key, work)`, which in one transaction deletes the caller's expired copy of the key, inserts the key `ON CONFLICT DO NOTHING` (a concurrent repeat waits on the uncommitted row, then reads the committed answer), runs the work in the same session and stores the status, the headers that matter (`ETag`, `Location`, `Content-Location`) and the JSON body. A replay answers the stored status, headers and body with `Idempotent-Replayed: true`; another request under the same key is 422 `/problems/idempotency-key-reused`. A refused request (4xx) rolls back with its work, so its key is not kept.
35. **F4's retry** now runs through `run_once`: a repeat within 24 hours answers the first 202 with the job as it stood, and the job is retried once.

### ETags (`core/etags.py`)

36. `etag(version)` gives `"<version>"`. `Depends(if_match)` reads `If-Match`: absent or blank is 428 `/problems/if-match-required`; `*` matches any version; a list is read item by item; weak tags (`W/"3"`) and malformed items never match (strong comparison, RFC 9110). `require_match` and `require_updated(rowcount)` give 412 `/problems/content-changed`; `VERSION_GUARD` is the `version = ANY(:allowed)` clause for `UPDATE … SET version = version + 1 WHERE id = :id AND …`. Proved on a probe route in the unit tests; no resource uses it yet. The contract operations that take `If-Match` (32 path files, among them `note.yaml`, `issue.yaml`, `reply.yaml`, `membership.yaml`, `workspace-settings.yaml`, `schedule.yaml`, `alert-rule.yaml`, `recipient-list-changes.yaml`, `source.yaml`, `kpi.yaml`, `cell.yaml`, `branding.yaml`, `agent-settings.yaml`, `approvers.yaml`, `organisation.yaml`, `me.yaml`) adopt it with their modules.

### B94

37. Every unexpected error, and every database error without a mapping, is logged at error level by `cellscribe.errors` as `unexpected error` with `trace_id` (the one in the answer), `error_class`, `method` and the route template (no IDs). The JSON formatter writes those named fields only; no message text, body, token or traceback.

### Values picked (proposed)

| Value | Picked | Options | Recommendation |
| --- | --- | --- | --- |
| Message ID | `<xact_id>:<id>` | `-` or `:` | `:`, the contract's example |
| Poll fallback | 2 s | 1, 2, 5 s | 2 s |
| Listener reconnect | 5 s | 1 to 30 s | 5 s |
| Queue per stream | 100 messages, then dropped | 50; 100; 1,000 | 100 |
| Streams per person | 5 per API process | 3; 5; 10; per tier | 5 (tabs plus a reconnect) |
| Replay rule | the named row exists and nothing after it is older than 5 minutes | the named row itself within 5 minutes | as picked: a quiet workspace does not force a refetch |
| Stream capability | membership only | a new `events.read` capability | membership only |
| Reconnect hint | `retry: 3000` | browser default (about 3 s); 1 to 10 s | 3 s |
| Idempotent failures | only successful answers stored | store 4xx too | successes only; a refused request can be fixed and sent again |
| Replay marker | `Idempotent-Replayed: true` | none | the header |

### For the user (part b)

| # | Question | Options | Recommendation |
| --- | --- | --- | --- |
| 7 | `job.progress` names resource type `job` (part a's retry did already); the contract's `LiveEvent.resource_type` lists `run`, `file` and `load` for it | (a) the contract keeper adds `job`; (b) map jobs to their run, file or load once the per-kind resolvers exist and drop `job` | (a) now, (b) with intake and analysis |
| 8 | The contract has no `/problems/idempotency-key-reused` response (07 §5 names it) and the retry path lists no 422 | (a) the contract keeper adds a shared `IdempotencyKeyReused` 422 to every operation with `IdempotencyKey`; (b) leave it to 07 | (a) |
| 9 | The stream's per-person limit is per API process | (a) per process now; (b) counted in the database across processes | (a) until there is more than one API process |
| 10 | Uvicorn waits for open streams on shutdown (graceful timeout) | (a) set `--timeout-graceful-shutdown` in the deployment batch; (b) close streams from a signal handler now | (a) |

### Consequences (part b)

- Two migrations, `p44_10` and `p44_11`, each with a downgrade; the dry run passes.
- Any long-open transaction anywhere in the database holds back the xmin horizon and so delays events; the login timeouts of ADR 0030 bound it.
- No tool directive added.

## Security fixes (11 Dec 2026)

From the 4.4 security review; each fix is the recommended option, built on auto.

- **M1 (B104).** `p44_12` replaces `audit.verify_and_anchor(text, text)` with `(text, text, bigint, bytea)`, `cs_scheduler` only; `core/jobs/digests.py` reads the latest digest back, checks its own hash with `hmac.compare_digest` and hands each chain's seq and hash to the check; a missing previous-day or damaged digest is logged at error level (decisions 18 and 19). New SQL refusal `expected-position-invalid` under the existing SQLSTATE `CS400`.
- **M2 (B94).** `create_app()` builds a `CellScribeApi` whose outermost ASGI layer (`core/error_containment.py`) stops an exception after the problem+json answer was sent (the handler already logged its class and trace ID) and answers a bare 500 with a trace ID if none was; `core/server_logs.py` filters `uvicorn.error` and `asyncio` so no exception text or traceback is written. The worker's lost-lock path retrieves a failed handler's exception, and the worker and scheduler loops log unhandled errors by class only.
- **L1.** The broadcaster's pass catches any exception (class logged, the workspace marked for another read, a 5 s pause); the reader and listener tasks run under `supervise`, which restarts them; `EventsRuntime.alive` reports both tasks running. Showing it on a readiness check is carried to 8.3 (`/healthz` stays a liveness check).
- **L2.** When the scheduler cannot take its advisory lock it reads the holder from `pg_locks` and `pg_stat_activity` and logs at error level, on every wait, when the holder's login is not its own (pid and login name only).
- **L3.** `/signed-files` accepts an expiry of 1 to 12 ASCII digits only (`[0-9]{1,12}`); anything else is 404.
- **L4.** `request_key` reads at most 1 MiB of body; a larger one is 422 `/problems/validation` with pointer `/` (the contract has no general 413; its 413s are upload-only). A body too deeply nested to parse is hashed as raw bytes.
- **L5.** An If-Match tag above 2^31 − 1 matches nothing, so it gives 412, not 500.
- **L6.** `uvicorn.access` lines carry the path without its query string, so signed links are never logged.
- **L7.** `p44_13` replaces `core.purge_model_call_text` and `intake.purge_rejects` so they skip workspaces under a retention hold (`core.held_workspaces()`), as the partition drops do. The prunes are unchanged.

No new SQLSTATE, problem type or environment variable. Two migrations, each with a downgrade. No tool directive added.
