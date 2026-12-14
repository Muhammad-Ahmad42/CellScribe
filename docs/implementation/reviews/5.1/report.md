# Batch 5.1 report · intake: mailboxes, the gate, files and the hosted mailbox's edge · 11 Dec 2026

**Built, checked and reviewed.** Nothing is committed. Following your instruction of 11 Dec 2026, batch 5.2 starts now, and the next stop for "go" is the end of Phase 5. Every decision below is built as recommended and can still be changed.

## 1. What was done

- **Groundwork** (run 1a, ADR 0033 · 1 to 26):
  - seven migrations (`p51_01` to `p51_07`);
  - the ClamAV client (`integrations/scanner/`);
  - type detection from content, archive limits and file-name cleaning;
  - the `ingest` job, which scans, checks the type and hands over to 5.2's `load`;
  - `getFile` and F4's file resolver;
  - B116, B121 (intake's part) and B127.
- **The hosted mailbox's edge** (`apps/mail-edge`): a Cloudflare Email Worker that signs each message with HMAC-SHA256 over seven lines, with shared test vectors.
- **Migration gate and follow-ups:**
  - `p51_08`: decimal attachment sizes, and `core.defer_job` kept in its workspace;
  - `p51_09`: the other job functions kept in theirs, and support loses `body_masked`.
- **Shared pieces and wiring:**
  - `core/rate_limits.py`;
  - `untrusted.py` (the `[U+XXXX]` escaping), `effective_rules.py` and `upload_source.py`;
  - one `ROUTERS` list in `main.py`, and the gate's kinds.
- **Five parts built in parallel** (ADR 0033 · 31 to 35):
  - the inbound hook;
  - the gate job;
  - quarantine and the rules (F7, J10);
  - sources and mailboxes (J7, E3, E4);
  - the upload route.
- **Known fixes:**
  - the hold reason `scan_unavailable` ("Not scanned") everywhere;
  - one mailbox source per mailbox (`p51_10`);
  - `paused` a strict boolean;
  - one person reference with "Former member".
- **Security review:** 24 findings (3 high, 8 medium, 13 low), each reproduced by a test. 23 are fixed, among them `p51_11`, which hides the raw headers from support. The edge's lone-field case is deferred to B133 (`reviews/5.1/security.md`).
- **QA:** one check per part, five flows across the parts, and a recheck after the fixes (`reviews/5.1/qa.md`).
- **Contract:**
  - the hook path;
  - `scan_unavailable`;
  - `quarantine_not_scanned` and the 409 `/problems/quarantine-not-scanned`;
  - the wider escaping rule.

  `packages/emails` and the web mocks follow the contract.
- **Ahead of time:** briefs for 5.2 to 5.8, checked as a set (`briefs/phase-5-overview.md`, 26 gaps with recommendations).

## 2. Evidence

- **`apps/api`:**
  - ruff and format are clean (496 files) and strict mypy is clean (495 files);
  - **554 unit tests pass, 1 expected failure (B133); 592 database tests pass, 0 fail.** Every migration applies and rolls back.
- **Other packages:**
  - `packages/contracts`: 175 tests;
  - `packages/emails`: 525 tests;
  - `apps/mail-edge`: 25 tests, typecheck and lint clean;
  - `apps/web`: typecheck and lint clean.
- **Rule checks:** 8,621 files, 0 problems.
- **Not run:** browser tests, by your instruction of 7 Dec 2026, and no live stack. The scanner was not run against the real image; the tests use `tests/fake_clamd.py`. The only use of the pinned image was reading its `clamd.conf` template to confirm `OLE2BlockMacros`.
- **Records:**
  - ADR 0033 (31 to 38 and the consequences);
  - `reviews/5.1/migrations.md`, `qa.md` and `security.md`;
  - the backlog: B116 and B127 done, B121 partly done, B133 to B141 new;
  - `apps/api/CLAUDE.md`;
  - the board.

## 3. Decisions (built as recommended; say if you want one changed)

| Decision | Options | Built |
| --- | --- | --- |
| Scanner down for 24 hours on an email | (a) hold with a new reason `scan_unavailable`; (b) reuse `unknown_type` | (a); `unknown_type` keeps its F7 meaning |
| Message-level MIME limits | (a) hold as `archive_limits`; (b) a new reason | (a) |
| Hook limits | (a) per recipient before the lookup, per workspace after it, 202 for unknown addresses; (b) one key-wide bucket | (a), after the review (M4, M5) |
| A known Message-ID with a different body | (a) store it under `<sha256:…>`; (b) drop it | (a) (L11) |
| Which results field the edge signs | (a) the topmost, only with the platform's authserv-id; (b) any field with that ID | (a); the lone-field case is B133 |
| Releasing a message with a part that was never scanned | (a) refused with 409 `quarantine-not-scanned`; (b) allowed with a warning | (a) (M8) |
| Escaping | (a) every format character, the controls, the line and paragraph separators and the variation selectors, in email text and file names alike; (b) the contract's first list | (a) (L13) |
| Slow scans | (a) clamd stops at 25 s and a file fails after three timed-out scans; (b) retry for 24 hours | (a) (L8) |
| Upload limits | per member and per workspace an hour, 60 and 600 in development | Built (L8) |
| ZIP layout | (a) strict: first entry at 0, entries in order, end record last; (b) lenient | (a), at the cost of refusing some valid but unusual ZIPs (H3) |
| Support's view of mail | (a) no `body_masked` and no `headers` (`p51_09`, `p51_11`); (b) all columns | (a) (M7) |
| A known upload SHA-256 | 409 in any state | Built |
| A released sorting hold | `agent` with dedupe `agent:<id>:released` | Built |
| A no-op `PUT /file-rules` | does not move the version | Built |
| Sources' `stale` and `partial` | (a) null until 5.2's loads; (b) guess from files | (a) (B141) |
| Upload problems with extension members | (a) the upload's own `UploadProblemError`; (b) widen `ProblemError` now | (a) (B139) |
| 429 on F7, J10 and the other routes | (a) later, with the other limits; (b) now | (a) (B140) |
| The deferred M3 test | (a) a strict expected failure, settled by a captured header block (B133); (b) refuse every lone field, which would sign nothing on normal mail | (a); RFC 8601 §5 has a conforming platform delete fields that claim its ID |

ADR 0033's questions 1 to 3 stay open for 5.2:

- **Question 1:** a file that waited 24 hours for the scanner fails while its job ends as done.
- **Question 2:** type refusals use `format_not_recognised`. 5.2 recommends (b): new codes.
- **Question 3:** 5.2's parser caps unpacked bytes at 500,000,000.

## 4. Problems found in the sources or the reference

- The hosted mailbox caps a message at 25 MiB. With base64 the largest mailed attachment is about 19.6 MB, so J10's 25 MB and 50 MB choices cannot be reached by mail (B132).
- 07 §7 puts `source_test` in intake, but it parses with the column map, and intake may not import normalisation (07 §3). It moves to 5.2 (`briefs/5.2.md`).
- F7's contract had no withheld code or problem for a message that was never scanned; both were added.
- The edge's safety depends on the mail platform following RFC 8601 §5. No source says whether it does (B133).

## 5. Next step

**Batch 5.2, normalisation**, starting now from `briefs/5.2.md`:

1. Wiring, with the migration gate (`p52_01` to `p52_08`, built on `p51_11`) and the contract gate alongside.
2. Parts A to E in parallel.
3. A QA check.

Reading Excel files waits for your yes on openpyxl, et-xmlfile, defusedxml and types-openpyxl, so part B builds the CSV path first. About a day.

## 6. Files created or changed

- **`apps/api/src/cellscribe/`:**
  - `modules/intake/`:
    - `hook/` (10 files), `gate/` (10), `quarantine/` (12), `rules/` (13), `sources/` (9), `mailboxes/` (5), `upload/` (8);
    - `archives.py`, `auth_results.py`, `detect.py`, `effective_rules.py`, `inspection.py`, `jobs.py`, `macros.py`, `masking.py`, `names.py`, `people.py`, `repository.py`, `router.py`, `schemas.py`, `service.py`, `texts.py`, `untrusted.py`, `upload_source.py`, `zip_structure.py`.
  - `core/`:
    - `rate_limits.py`, `idempotency/upload.py`, `access/route_walk.py`, `db/audit.py`, `db/values.py`, `events/registry.py`;
    - `jobs/` (catalogue, context, registry, repository, runner, upkeep kinds, worker);
    - `queue/` (repository, router, service, subjects).
  - `integrations/`: `scanner/` (4 files) and `storage/` (interface, links, local).
  - `main.py`, `job_kinds.py`, `worker.py`, `seed/job_rows.py`, `seed/records.py`.
  - migrations `p51_01` to `p51_11`.
  - 114 test files, new or changed: unit and integration tests for each part, `test_security51_*` (22), `test_intake_flows.py`, `test_job_guards.py`, `test_rate_limits.py`, `test_p51_10.py`, `test_p51_11.py`, and the shared tools.
- **`apps/mail-edge/`:** new package (src, test, config).
- **`packages/contracts/`:** 29 OpenAPI files, 5 test files, `generated/schema.ts` regenerated.
- **`packages/emails/`:** `messages/en.json`, a fixture and its tests.
- **`apps/web/`:**
  - E3's and J7's decimal size checks and fixtures;
  - F7's hold reasons, words, mocks, problems and toast, with `quarantine-scan.ts`;
  - the seed's job types;
  - the live-event fixtures;
  - two message files.
- **`infra/`:** `env.example`, `compose.yaml` (the `scan` profile), `clamav/clamd.conf`, `seed/cellscribe-seed.json`.
- **`docs/implementation/`:**
  - ADR 0033 and ADR 0034;
  - `reviews/5.1/` (migrations, qa, security, this report);
  - `briefs/` (5.1 to 5.8 and the overview);
  - `phase-5-board.md`, `backlog.md`, `PROGRESS.md`;
  - the F7 spec row;
  - `10b-build-plan-backend-and-release.md`.
- **`apps/api/CLAUDE.md`.**
- **Removed** (placeholders, once their folders held real files): `apps/api/src/cellscribe/modules/intake/.gitkeep`, `apps/mail-edge/.gitkeep`.

## Models used

| Work | Model | Reviewed by |
| --- | --- | --- |
| Orchestration, wiring, shared pieces, integration, records, this report | Opus 5.5 (main thread) | Checks rerun |
| Groundwork (run 1a) | Opus 5.5 (`backend-builder`), before ADR 0034 | Main thread; migration gate |
| The edge, the five parts, the known fixes, the security fixes | Sonnet 5.5 (`backend-builder`) | QA per part, then the security review |
| Migrations `p51_08` to `p51_11` and the migration gate | Sonnet 5.5 (`database-specialist`) | Main thread reran the database tests |
| Contract, emails and web mocks | Sonnet 5.5 (`api-contract-keeper`) | Contract tests, rerun by QA |
| QA per part, across the parts and the recheck | Sonnet 5.5 (`qa-engineer`) | Main thread |
| Security review | Opus 5.5 (`security-reviewer`), three lenses | Each finding reproduced by a test |

No Fable (ADR 0034).

## Tool directives used

| File | Line | Directive | Why there was no clean fix |
| --- | --- | --- | --- |
| `apps/api/src/cellscribe/modules/intake/macros.py` | 33 | `# noqa: S314` | The standard library's XML parser reads `[Content_Types].xml`, after a DOCTYPE is refused and under a 1 MiB cap. defusedxml would remove it, and it waits for your yes (5.2's packages) |
| `apps/api/src/cellscribe/tests/test_security51_edge_planted_results.py` | 23 | `# noqa: S603` | The test runs `node` on the edge's own file with a fixed argument list and no shell; ruff flags every subprocess call |
| `apps/api/src/cellscribe/tests/test_quarantine_qa_units.py` | 57 | `# type: ignore[arg-type]` | A test factory overrides a dataclass's fields by name from a mixed dict; mypy cannot type the unpacked dict |
| `apps/api/src/cellscribe/tests/test_sources_qa_rules.py` | 28 | `# type: ignore[arg-type]` | The same pattern |

Seven more directives the parts added were removed with clean fixes: `test_gate_senders.py` (3), `test_intake_tenancy.py` (1), `test_upload_receive.py` (2) and `test_upload_qa_receive.py` (1). The other listed directives predate 5.1 (`test_processes.py:38` from 4.4, `lint-rules.test.ts:1`, `10-keycloak.sh:1`).
