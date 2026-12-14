# ADR 0033 · Intake (batch 5.1)

- **Status:** proposed, built on auto at the user's instruction of 10 Dec 2026, so every choice below is the recommended option of the batch brief, recorded as proposed. Later runs of the batch add their own sections.
- **Scope of run 1a:** the database changes of the batch; storage `delete` and a streaming put; the ClamAV INSTREAM client and its compose service; type detection and archive limits; the `ingest` job; `GET /v1/workspaces/{ws}/files/{fileId}`; F4's file and target resolvers (B121); the start-up fresh-check walk (B116); the signer's workspace guard (B127); the seed's kind rename and ID-only payloads (B130).
- **Packages:** none added by run 1a. python-multipart 0.0.34 was added by the main thread with the user's approval of 11 Dec 2026, for run 1b's upload route. The ClamAV image was approved the same day and pulled by the main thread.

## Run 1a · decisions

### Database (`p51_01` to `p51_07`, each with a downgrade)

1. **`intake.file`** gains `replaces_load_id` (a foreign key to the load in the same workspace), `job_id` (the file's current job; a plain `bigint`, since `cs_app` has no grant on `core.job` and jobs are pruned after 30 days) and `failure_trace` (32 hex characters).
2. **One upload source per workspace:** a partial unique index on `intake.source (workspace_id) WHERE kind = 'upload'`. No backfill: the source is made on first use with `ON CONFLICT … DO NOTHING` (run 1b), and `ensure_sources` (5.8) makes it with the workspace.
3. **`intake.mail_message`** gains `subject` (at most 998), `from_name` (at most 256), `envelope_to` (3 to 254), `body_masked` (at most 20,000 characters) and `body_removed_at`.
4. **`intake.attachment`** gains `verdict` (`allowed`, `type_not_allowed`, `too_large`, `infected`, `archive_limits`, `not_checked`) and `threat_name` (`[A-Za-z0-9][A-Za-z0-9._:/-]{0,127}`, only on an infected attachment).
5. **One version for the file-rule set:** a new `intake.file_rule_set (workspace_id, version, updated_by, updated_at)` with forced row-level security and the row-audit trigger; `intake.file_rule.version` is dropped (the contract's single ETag wins). `core/db/audit.py` gains `LATER_ROW_AUDITED` so `p3_23` is not changed.
6. **`core.job_subjects(bigint[])`** for `cs_app`: the current workspace's jobs only, at most 201 IDs, returning each job's ID, kind and only the payload keys named `*_id` whose values are UUIDs (B121).
7. **`core.defer_job(id, worker, token, seconds)`** for `cs_app` and `cs_scheduler`: hands the job back without using an attempt, due after 1 s to 1 h, keeping its step. A handler raises `JobDeferredError(seconds)`; the runner and worker call the function.
8. **`intake.purge_message_text()`**: `body_masked` cleared after 90 days, built from `p44_13`'s template, so workspaces under a retention hold are skipped; it joins the `purge` kind's list (step "Clear old email text").

### Storage

9. `Storage.put_stream(key, chunks, overwrite=False) -> bytes written` and `Storage.delete(key)`. The local driver writes the stream to a temporary file in the target folder and links it (write-once kept); a broken stream leaves nothing; deleting a missing object is not an error.
10. **B127.** `LinkSigner.sign(key, caller, purpose)` takes the caller's workspace (None for the platform) and raises `SigningRefusedError` when the key's workspace is not the caller's.

### Scanner (`integrations/scanner/`)

11. **Client.** A hand-written INSTREAM client on asyncio streams: `zINSTREAM\0`, 64 KiB chunks with a 4-byte big-endian length, a zero-length end; the answer is read up to its NUL with a 1,024-byte limit. `stream: OK` is clean; `stream: <name> FOUND` is infected, the name cleaned to `[A-Za-z0-9._:/-]`, at most 128, else `unknown`. Every other answer, a connection failure, a timeout or a stream over 50,000,000 bytes is **not checked** (with a reason code), which the job treats as the scanner being down.
12. **Settings, no defaults:** `CELLSCRIBE_SCANNER_HOST`, `CELLSCRIBE_SCANNER_PORT`, `CELLSCRIBE_SCANNER_TIMEOUT_SECONDS` (1 to 600). The worker needs them; the API does not yet.
13. **Compose.** Service `clamav` under the profile `scan`, `clamav/clamav:1.5.5@sha256:cc5dfc094ba3afcec914ce00a860e9263d24ac6625131fc69c943cdd2bae5f56` (the official stable image with signatures, read from Docker Hub on 11 Dec 2026), published on `127.0.0.1:3310`, a volume for `/var/lib/clamav`, and `infra/clamav/clamd.conf` mounted read-only: `StreamMaxLength 60M`, `MaxFileSize 60M`, `MaxScanSize 240M`, `AlertExceedsMax yes`, `AlertBrokenExecutables yes`, archives, OLE2, PDF and HTML scanned.
14. **Tests** use a fake clamd (`tests/fake_clamd.py`) that flags the standard test virus, which it builds at run time from a shifted copy, so the repository never holds it. One integration test starts the pinned image with that config (freshclam off) when it is present locally and skips otherwise; it never pulls.

### Types and archives (`modules/intake/`)

15. **From content only.** Refused by header: OLE2, PE (`MZ`), ELF and PDF. A ZIP header leads to the archive check, then XLSX when `[Content_Types].xml` and `xl/workbook.xml` are present, else a plain ZIP. XLSX is refused with any `vbaProject.bin` or a `macroEnabled` content type (`[Content_Types].xml` read only up to 1 MiB). CSV: UTF-8 (BOM allowed) or UTF-16 LE or BE with its BOM, decoded strictly to the end, with no NUL. Anything else is `type_not_allowed`.
16. **Archive limits:** depth 2 (an archive inside an archive is allowed, one more level is not), 50 entries counted across levels, unpacked-to-packed ratio 100 for each member and for the archive, no encrypted member, no absolute, drive-letter, NUL or `..` member path; a nested archive is read only up to 50,000,000 bytes. A damaged archive is `type_not_allowed`.
17. **File names:** NFC, the base name after `/` or `\`, control characters and the bidi and zero-width marks (U+061C, U+200B to U+200F, U+202A to U+202E, U+2060, U+2066 to U+2069, U+FEFF) removed, trimmed, at most 255 characters keeping a short extension; empty, `.` and `..` give no name. Names never enter storage keys.

### The `ingest` job

18. **Payload** `{"file_id": …}` (dedupe `ingest:<file_id>`, written by run 1b). Label "Receive a file" (the fixture's), steps `waiting_for_scan` "Scanning the file" and `checking_file` "Checking the file" (E3's copy).
19. **Flow.** Nothing happens unless the file is `received` or `checking` with a stored object whose key belongs to the job's workspace (else the attempt fails as a bad payload and nothing is scanned). `waiting_for_scan`: the file goes to `checking`, the object is streamed from storage to clamd. Not checked: the job is deferred with a back-off of a quarter of the file's age, between 60 s and 15 minutes, using no attempt; after 24 hours from `received_at` the file fails as `attempts_exhausted` with a trace and the job ends. Infected: the object is deleted first, then in one transaction the file becomes `infected` with `malware_found`, a trace and no object key, a `job.progress` event for the file and the audit event `file.infected` with the threat name and trace. Clean: `checking_file` copies the object to a private temporary folder and reads its type; a refusal fails the file as `format_not_recognised` (audit `file.failed` with the verdict); CSV or XLSX enqueues 5.2's `load` job (`{"file_id"}`, dedupe `load:<file_id>`), sets `file.job_id` and the media type, writes `file.checked`; the file stays `checking`.
20. **Events.** Each step and each settlement adds a `job.progress` event with resource `file` and the file's ID, beside the existing `job` event from `set_step`.
21. **Audit actor** is `system` (a job has no user), inserted late in each transaction (B105).

### Reads

22. **`getFile`** (`loads.read`): the file and its latest load (by `started_at`, then ID). `step` is the current job's step when the file is open (`received`, `checking`, `loading`) and the step is one of the contract's `FileStep` values, else null. `health_score` only when loaded; `days` from the load; `reason` on `failed` and `infected`, with the trace for `attempts_exhausted` and `malware_found` and the rows for `rows_rejected`. Another workspace's file is 404.
23. **Failure text** (proposed): `format_not_recognised` "CellScribe can't read this file as a CSV or XLSX file." (the job refuses by type; E3's "doesn't recognise this file's columns" belongs to 5.2's mapping failure), the other three as E3 states them.
24. **B121.** `JobKind` gains `subjects`, a resolver from payload IDs to a `JobSubject` (file name, load, target kind and ID). F4's list, summary and retry read `core.job_subjects` for the jobs on the page and call each kind's resolver in the same transaction. Intake's resolver serves `ingest`: the file's name, its latest load, and the target `load` once there is one. `files_in_progress` lists running jobs (up to 200) whose resolver names a file, with the step text (or the label) and the start time. The registry of every kind is built in `cellscribe/job_kinds.py` and kept on `app.state.jobs`; the worker uses it too.
25. **B116.** `core/access/route_walk.py` holds the walk the test had; `create_app()` calls `refuse_missing_fresh_checks` after mounting the routers, so an app with a write route under a marked capability without its check does not start.

### Seed (B130)

26. The web export maps "Receive a file" to `ingest` and "Process an email" to `gate`, and writes payloads of IDs only (`load_id`, `run_id`, `message_id`, `report_id`); `infra/seed/cellscribe-seed.json` was re-exported and `seed:check` passes. The fixture's waiting ingest job has no file ID, so its payload is empty and its file reads null until the seed holds file rows (5.2).

Sizes are decimal MB everywhere (P236): 50,000,000 bytes a file; clamd's limits sit above it.

### Migration gate, follow-ups and wiring (11 Dec 2026)

27. **`p51_08`** (the gate's fixes): `file_rule.max_bytes` is one of 5,000,000, 10,000,000, 25,000,000 and 50,000,000, older values rounded down with 5,000,000 at least (question 4 below, done); `core.defer_job` filters on `workspace_id IS NOT DISTINCT FROM core.current_workspace()`, because it crossed workspaces. Record: `reviews/5.1/migrations.md`.
28. **`p51_09`**: `set_job_step`, `release_job`, `heartbeat_job` and `finish_job` get the same filter, so a tenant login touches only its own workspace's jobs and a platform job only when no workspace is set (the worker already runs them with the job's workspace); support logins read every column of `intake.mail_message` except `body_masked`, through column grants, so a later column there needs its own grant to `cs_support`.
29. **Shared pieces written before the parts:** `core/rate_limits.py` counts fixed windows in `core.rate_limit` under a scope and the subject's SHA-256, never the subject, and only up to the limit; `modules/intake/untrusted.py` turns bidi, zero-width and control characters into `[U+XXXX]` as the contract defines and clips whole tokens; `modules/intake/effective_rules.py` gives the gate and J10 the same attachment rules (XLSX, CSV and ZIP at 25,000,000 bytes unless set) and the set's version (1 when no row); `modules/intake/upload_source.py` creates a workspace's one upload source on first use.
30. **Wiring:** `main.py` mounts every router from one `ROUTERS` list, and the five parts' routers are mounted before they are built; `job_kinds.py` registers the gate's `KINDS`. The hand-over between the hook, the gate and quarantine (the message row, the `gate`, `agent` and `notify` jobs, the hold) is fixed in four agreements in the parts' briefs, so the parts are built at once (ADR 0034).

### The five parts (11 Dec 2026)

31. **The hook** (`modules/intake/hook/`, `POST /v1/hooks/mail-routing`): it checks the edge's HMAC-SHA256 over seven LF-joined lines with the current or the previous key (`CELLSCRIBE_HOOK_KEY_ID`, `_SECRET`, `_PREVIOUS_KEY_ID`, `_PREVIOUS_SECRET`), refuses a stamp outside the window (`_WINDOW_SECONDS`), and limits calls per recipient before the mailbox lookup (`_RECIPIENT_LIMIT`) and per workspace after it (`_WORKSPACE_LIMIT`). An unknown address answers 202 with nothing written. It stores the raw message once per Message-ID and body, writes the message row (agreement A) and queues `gate` (agreement B).
32. **The gate** (`modules/intake/gate/`, job kind `gate`, `modules/intake/masking.py`, `modules/intake/auth_results.py`): it parses the message within limits and a time budget, decides authentication from the signed results (DMARC aligned with the From domain), masks and escapes the subject, the from name and the body, types and scans each attachment against the file rules (agreement D), and holds or passes the message, queueing `notify` and `agent` as agreement C sets out. A scanner down for 24 hours holds with `scan_unavailable`.
33. **Quarantine and the rules** (`modules/intake/quarantine/`, `modules/intake/rules/`): F7's list, details, release, delete and allow-sender, and J10's sender allow-list and file rules (`GET` and `PUT /file-rules`). A no-op `PUT` does not move the rules' version. Release is refused for an infected message (409) or one with a part that was never scanned (409 `/problems/quarantine-not-scanned`); a released sorting hold queues `agent` with dedupe `agent:<id>:released`.
34. **Sources and mailboxes** (`modules/intake/sources/`, `modules/intake/mailboxes/`, `modules/intake/people.py`): J7's sources list and `PATCH` (pause and resume, `paused` a strict boolean), E3 and E4's mailboxes. A person who left shows as "Former member". `ensure_sources` creates each workspace's sources with `ON CONFLICT`; `p51_10` allows one mailbox source per mailbox.
35. **Uploads** (`modules/intake/upload/`, `POST /v1/workspaces/{ws}/files`, `core/idempotency/upload.py`): a streamed multipart body of at most 50,000,000 bytes, its name cleaned, its type and replaced load checked, the object stored before the idempotent transaction, then the file row, the `ingest` job and the audit event. A known SHA-256 in any state answers 409. Uploads are limited per member and per workspace each hour. The upload raises its own `UploadProblemError`, because `ProblemError` cannot carry extension members (B139).
36. **`p51_10`** adds `scan_unavailable` to the hold reasons and the one-mailbox-source index; **`p51_11`** hides `intake.mail_message.headers` from support (security finding M7).

### Security fixes (11 Dec 2026)

37. The review found 24 issues (3 high, 8 medium, 13 low); the record is `reviews/5.1/security.md`. 23 are fixed, each with a reproduction test. The edge's lone-field case (M3) waits for a header block captured from the live platform (B133).
38. **Decisions built as recommended (proposed):** the hook's key-wide bucket gives way to per-recipient and per-workspace limits; a Message-ID seen with a different body is stored under `<sha256:…>`; the edge signs only the topmost results field carrying its own authserv-id; release of an unscanned message is refused rather than allowed with a warning; the escaping covers every format character plus the separators and variation selectors listed in the record, in email text and in file names alike; a file fails after three timed-out scans; upload limits of 60 per member and 600 per workspace an hour in development; every ZIP must have a strict layout; the MIME pre-scan holds a message with more than about 220 boundary-like lines.

## Values picked (proposed)

| Value | Picked | Options | Recommendation |
| --- | --- | --- | --- |
| Scan limit | 50,000,000 bytes streamed; clamd's StreamMaxLength 60M | equal; above | above, so clamd never cuts a legal file |
| Scan time limit | from `CELLSCRIBE_SCANNER_TIMEOUT_SECONDS` | fixed | a setting; 30 s in development |
| Back-off while the scanner is down | a quarter of the file's age, 60 s to 15 minutes | fixed 5 minutes; the job's 1/5/30 | age-based: quick at first, quiet later |
| Wait before failing | 24 hours from `received_at` | 1 h; 24 h | 24 h, as the brief |
| Nested archive read | at most 50,000,000 bytes | none | capped |
| Job list resolver page | the page's jobs; running jobs up to 200 for the summary | all | as picked |

## For the user

| # | Question | Options | Recommendation |
| --- | --- | --- | --- |
| 1 | A file the scanner could not reach for 24 hours fails with `attempts_exhausted` while its job ends as done, so F4 shows no failed job | (a) as built, the file carries the failure and trace; (b) also dead-letter the job | (a); F4 shows file failures with 5.2's load view |
| 2 | Type refusals inside the job use `format_not_recognised`, the only fitting code of `FileFailure` | (a) as built; (b) the contract keeper adds `type_not_allowed` and `archive_limits` codes | (b) for clarity, low priority: uploads are refused with 415 before the job (run 1b) |
| 3 | An unpacked ratio of 100 still lets a 50 MB XLSX unpack to 5 GB | (a) 5.2's parser caps the unpacked bytes it reads; (b) add a total unpacked cap here | (a), with a cap of about 500 MB proposed for 5.2 |
| 4 | `intake.file_rule.max_bytes` still checks 1 to 52,428,800 (`mvp8_03`) | (a) run 3 narrows the check to 50,000,000 with a new migration (P236: decimal MB); (b) leave the wider check | (a). **Done** in `p51_08` (decision 27) |

## Consequences

- Seven migrations; the dry run applies and rolls back each.
- The worker now needs the three scanner variables (named in `infra/env.example`). It also now passes the storage driver itself to the platform worker: it passed the runtime holding it, so `audit_digest` and `audit_verify` could not find storage outside the tests (found and fixed in this run).
- `EventType` gains `quarantine.changed` (resource `email`), which the contract keeper added in parallel; the registry test compares the two.
- Eleven migrations in all (`p51_01` to `p51_11`); the head is `p51_11`, and 5.2's first migration builds on it.
- New variables, named in `infra/env.example`: the hook's seven (`CELLSCRIBE_HOOK_*`), the gate's two (`CELLSCRIBE_GATE_SENDER_LIMIT`, `CELLSCRIBE_GATE_WORKSPACE_LIMIT`) and the two upload limits; the API refuses to start without the upload limits, and the scanner settings refuse a time-out of 25 s or less. clamd gains `MaxScanTime`, read time-outs and `OLE2BlockMacros`.
- The contract gains the hook path, `scan_unavailable`, `quarantine_not_scanned` and the 409 `/problems/quarantine-not-scanned`; `packages/emails` gains the "Not scanned" reason; the web mocks follow both.
- Four tool directives, listed in the batch report: `# noqa: S314` in `macros.py` (the standard library's XML parser, with a DOCTYPE refused and a 1 MiB cap, until defusedxml is approved), `# noqa: S603` in one test that runs `node` with fixed arguments, and `# type: ignore[arg-type]` in two test factories that override dataclass fields from a dict.
