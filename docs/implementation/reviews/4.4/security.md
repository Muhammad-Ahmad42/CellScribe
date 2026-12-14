# Batch 4.4 · security review · 11 Dec 2026

By the `security-reviewer` (Opus 5.5), read-only. It ran the full suite (425 tests pass) and its own probe scripts against throwaway Testcontainers databases with the bootstrap and every migration, and served the API under Uvicorn on random ports. It started no compose stack, touched neither port 8000 nor `aivision-db`, and changed no repository file. Probes: the session scratchpad's `review44/probes/` (`p_db.py`, `p_db2.py`, `p_stream.py`, `p_links.py`, `p_misc.py`, `../b94app/b94_app.py`).

**First verdict: fail, 10 open findings (0 critical, 0 high, 2 medium, 8 low). After the fixes: 0 open in 4.4; L8 is carried (B122).** Nothing let a job, a stream, a signed link or a request read or write another workspace's data, or reach another person's events.

| # | Level | Finding | Outcome |
| --- | --- | --- | --- |
| M1 | Medium | B104 does not catch an owner who cuts a chain's tail: a login with the owner's powers can grant itself DELETE, cut the tail and move both the chain head and `audit.verified_position` back, and the next check is clean. The digest written to storage is never read back, and a missing previous digest passes quietly | **Fixed**, checked |
| M2 | Medium | B94 is not met under Uvicorn: Starlette re-raises after the handler, so Uvicorn prints the traceback with the exception's message (tenant text included); a response validation failure prints its input; the worker's lost-lock path would leave a failed handler's exception for asyncio to print | **Fixed**, checked |
| L1 | Low | The broadcaster's reader stops for good on an error that is not a database error (a pool timeout, for one); streams stay open on heartbeats and receive nothing | **Fixed**, checked; a readiness check is B128 (8.3) |
| L2 | Low | Any login can take the scheduler's advisory lock 4400440044; the real scheduler then waits, logging only at INFO, and no checks, prunes, digests or partitions run | **Detected**: logged as an error on every wait |
| L3 | Low | `/signed-files?expires=²` answers 500 without a session: `str.isdigit()` accepts superscript digits that `int()` refuses | **Fixed**, checked |
| L4 | Low | A deeply nested JSON body gives a 500 on any idempotent route (`RecursionError` is not caught), and the body is read at any size | **Fixed**, checked |
| L5 | Low | An `If-Match` tag above the integer range gives a 500 (SQLSTATE 22003) once a resource adopts the version guard | **Fixed**, checked |
| L6 | Low | Uvicorn's access log records signed links in full, so whoever reads the logs can fetch the file for 10 minutes | **Fixed**, checked |
| L7 | Low | The two new purges (model-call text, rejected rows) ignore the workspace retention hold that partition drops honour | **Fixed**, checked |
| L8 | Low | `cs_scheduler` and `cs_operator` can set `app.user_id` to a made-up user, which the platform chain records as the actor; operator names are self-declared on one shared login | Carried with B106's agent part (B122) |

## Verdicts on ADR 0031's proposals

- Signed-link route outside the contract: accept once L3 and L6 are fixed. When the first signer arrives (5.1), refuse to sign a key from another workspace; serve links from a cookieless origin of their own when deployed.
- Audit checks as platform jobs under `cs_scheduler`: accept; the function returns counts and positions only. M1 must be fixed.
- S3 driver later: accept. Then use a maintained client with an allowed licence, conditional writes (`If-None-Match: *`) for write-once, Object Lock on `platform/audit-digests/`, presigned links of 10 minutes or less with type and disposition forced, and the same key checks.
- Stream limit per process: accept while there is one API process; add a total cap per process and a limit on how often streams open when rate limits land.
- Only successful idempotent answers stored: accept; module routes with outside effects must still be safe to repeat.
- Replay rule: accept. Two small notes: cursor IDs are global counters and so show other tenants' volume, and a guessed cursor shows whether another person's notification row exists.
- Question 10 (Uvicorn's graceful-shutdown timeout in the deployment batch): accept.

## What held

- **Tenancy in jobs and streams.** A handler's workspace comes from the job row, never the payload. `cs_app` claims only jobs with a workspace; `cs_scheduler` claims only platform jobs and has no table grants, and a platform kind enqueued by a tenant is never claimed. The broadcaster reads as `cs_app` under row-level security for the subscribed workspace; the listener only listens.
- **The stream.** A non-member gets 404; a cursor from another workspace gives `reset`; per-person rows are filtered live and on replay; membership is re-read and the stream closes when the token expires; the per-person limit held after 30 abrupt disconnects; a 50,000-row replay took 2.6 s; streams hold no database connection.
- **Signed links.** The signed message is unambiguous; swapping the purpose or key, or an expiry over 10 minutes ahead, is refused; the comparison is constant-time and the key needs 32 bytes; every refusal is the same 404; `..`, dot-files, empty parts and symlinks out of the root are refused; content types come from an allow-list, inline only for PNG, JPEG and PDF; the disposition header is safe; CSP sandbox, `nosniff`, `no-referrer` and `no-store` are sent; writes are write-once and atomic, and no workspace key reaches `platform/`.
- **Database functions.** `audit.verified_position` refuses SELECT, INSERT and UPDATE to all four logins. B103: only `cs_scheduler` may call it; 8 concurrent calls left one live token; no token reaches a chain; the expiry is not moved. B106: the operator actor is accepted only from `cs_operator` and only on the platform chain. Prunes and purges: `cs_scheduler` only, 10,000 rows a call, no audit table touched. B114: 16 concurrent first sign-ins with two emails made one row and no error. A full walk of a 300,000-event chain took 2.4 s.
- **Requests and logs.** Idempotency is scoped by workspace and person, hashes the method, path, query and canonical body, compares in constant time, keeps no refused request and stores only server-set headers. Weak ETags never match and `*` counts only on its own. The app's own JSON log lines hold no message text, body or token.

## Also found by the contract keeper (same day)

- The API sends an `Idempotent-Replayed: true` header and a 503 `/problems/unavailable` with `Retry-After: 1` when a repeat arrives while the first request is still running; the contract documents neither (B123).
- `paths/audit-verify.yaml` says `job.progress` names `audit_chain`, which neither the contract's list nor the API's registry has; the registry lacks `knowledge_document`, which the contract lists from V1 (B123).
- Four web mocks disagree with the contract in values: the reused-key error's type and title, `source_test` and `agent_run` resource types, and string versions on job events (B124).

## Fix record

The `backend-builder` (Opus 5.5) fixed M1, M2 and L1 to L7 on 11 Dec 2026, each as recommended; the details are in ADR 0031, "Security fixes". Two migrations (`p44_12`, `p44_13`), no package, no new SQLSTATE, problem type or variable, no tool directive.

- **M1.** `audit.verify_and_anchor` now takes the digest's seq and hash for the chain (`core/jobs/digests.py` reads the latest digest back and checks its own SHA-256); the reviewer's cut, which moves the head and the verified position back, now fails as `behind`, and a refilled cut as `rewritten`. A missing previous digest is an error log line. A cut after the last digest, or by someone who also controls storage, is still not caught (B125).
- **M2 and L6.** An outermost ASGI layer stops an error after the answer was sent; filters on `uvicorn.error` and `asyncio` drop exception text and tracebacks; `uvicorn.access` lines carry no query string. Proven by serving a probe app under `uvicorn --factory`: neither the marker text, the email address, `Traceback`, nor `sig=` reaches the output, and each 500 carries its trace ID. The worker's lost-lock path retrieves the handler's exception.
- **L1.** The reader catches any error and both tasks are supervised and restarted; a once-failing session factory still delivers the event.
- **L2.** A lock held by another login is logged at error level on every wait (pid and login only).
- **L3 to L5.** ASCII-only expiry digits; a 1 MiB body cap (422 with pointer `/`, as the contract has no general 413) and raw-bytes hashing for deep nesting; If-Match tags above 2^31 − 1 match nothing (412).
- **L7.** The two purges skip held workspaces.

The main thread read the new code (`error_containment.py`, `server_logs.py`, `digests.py`, `p44_12`) and reran every check: ruff and format clean (273 files), mypy strict clean (272 files), 226 unit and 228 database tests pass (every migration applies and rolls back), rule checks 8347 files with 0 problems. No second review was run; the fixes are narrow and each has a regression test from the reviewer's probe.
