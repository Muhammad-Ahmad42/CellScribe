# Batch 4.2 report · database foundation · 10 Dec 2026

**Built and checked, waiting for your acceptance and the proposed decisions below.** Nothing is committed. Batch 4.1 is also still waiting for your acceptance (`reviews/4.1/report.md`).

## 1. What was done

- **Database layer** in `apps/api/src/cellscribe/core/db/`: login settings, async engine (connects as the ordinary role `cs_app`, so B92 is met), the bootstrap that creates the roles, helpers for forced row-level security and definer functions, and `core/tenancy.open_transaction`, the only code that sets the workspace and user for a transaction.
- **Roles:** `cs_owner`, `cs_definer` (the only one that bypasses row-level security), `cs_app`, `cs_support`, `cs_scheduler`, `cs_operator` and the `cs_migrator` login. Logins hold SCRAM verifiers; no migration names a password.
- **Schema by Alembic:** 73 migrations, 74 tables in twelve schemas (every table with `workspace_id` has forced row-level security and composite foreign keys), 66 functions, 60 of them definers with a pinned `search_path`. KPI and outbox tables are partitioned by month.
- **Audit:** three hash chains (workspace, organisation, platform) on one chain head table, append-only for every login, with verify functions and a version 1 hash form that a Python verifier reproduces. Row triggers audit 17 security and configuration tables.
- **Onboarding and membership functions:** invitations (create, withdraw, reissue, preview, accept by raw token), membership changes within an organisation, deactivation that ends memberships, support grants limited to 7 days, the support mark, retry of jobs.
- **Test harness:** Testcontainers on the pinned image (helper container off); 136 database tests including isolation of every tenant table found by the catalogue, role scopes, tamper detection, concurrent writers and migration rollback.
- **P276:** the CI job `api` in `.github/workflows/ci.yml` (written, not yet run: its first run is the first push). **P279:** `internal` joined the shared server error in the contract.
- **Security review twice.** The first review failed (2 high, 6 medium, 6 low). Ten more migrations and a row audit fixed them; the second review closed all of them in scope and found 3 new low findings (`security.md`). ADR 0028 records everything.

## 2. Evidence

- `ruff check`, `ruff format --check` (131 files), `mypy` strict (130 files): pass, rerun by me on 10 Dec 2026.
- Tests: 46 unit passed, 136 database passed, 0 failed, 0 skipped (database tests run by me in throwaway containers; none left behind). The contract's 148 tests pass.
- Rule checks: 8191 files, 0 problems.
- The second review ran its own probes on its own container: every original finding closed; the three chains verify; Python rebuilds the stored hashes; a cut tail is reported; a downgrade past a chain with rows is refused and rolls back whole.
- Record: `reviews/4.2/security.md`, ADR 0028 (`adr/0028-batch-4-2-database-foundation.md`).

## 3. Decisions needed

The builders proposed these and the reviews agree. Each is built as the recommendation, so accepting all costs nothing; changing one costs a migration.

| Decision | Options | Recommendation |
| --- | --- | --- |
| Last workspace admin | (a) refuse deactivating them with CS409; (b) end their membership and leave the workspace with no admin | (a). The review confirmed a way out: an organisation admin makes themselves that workspace's admin first |
| First organisation admin's token (the `send` job has no user) | (a) a platform function for `cs_scheduler`, built in 4.4 under the conditions in B103; (b) provisioning hands the token to the operator | (a). (b) puts a live credential in a terminal outside the audit trail. Until then a new organisation cannot get its first admin |
| `set_support_user` when the mark does not change | (a) return false and write no event; (b) return true for any existing user | (a), plus CS404 for an unknown user (B107) |
| How audited writes are guaranteed | (a) services write their own events in the same transaction, the actor bound to the session, plus row triggers on 17 configuration tables; (b) triggers on every table | (a). Phase 5 reviews must check every write |
| Hash form | (a) version 1: PostgreSQL's `jsonb` text of an array that starts with the version and chain kind; (b) the source's `concat_ws('|')` text | (a), it is unambiguous and the review accepts it |
| Partitioning `audit.event` | (a) none until 50 million rows; (b) yearly partitions now | (a) |
| Deleting the newest rows | (a) a daily digest outside the database and the verify job's last position, a release requirement (B104); (b) nothing more | (a). The owner role can still change the database; only the digest catches that |
| `core.workspace_zone` (an MVP table not built yet) | (a) build it in 4.3 next to workspace settings; (b) a small follow-up now | (a) |
| Parts 1 to 2b, as listed in ADR 0028 | Built-in `uuidv7()` in definer functions; both region columns on `core.workspace`; `core.job` with forced row-level security and no `cs_app` access; PUBLIC `CONNECT` and `TEMP` revoked in 8.1; partitions from 3 months back to 2 ahead and the drop at the longest retention; `kpi.group_day` not partitioned; the six tables 04 §6 names that the brief omitted; note edits as `ai.note` plus `ai.note_version`; two platform functions left for 4.4 (B99) | Accept all as built |

## 4. Problems found in the sources or the reference

- 04 §6 names six tables the build brief did not list (`delivery.report`, `ai.facts_packet`, `ai.note`, `ai.number_check`, `ai.label`, `ai.model_call`); they were built.
- The audit hash formula in the source (`concat_ws('|', …)`) is ambiguous when a field holds the separator, so version 1 replaces it (decision above).
- J3-Q2 says an organisation admin is not deactivated in the MVP; the first build allowed it. Fixed.
- Three low findings from the second review are in the backlog: a transaction left open stalls its workspace (B105), the agent actor is not checked and platform actions record `system` (B106). Carried: pool reset and start-up check (B100), separate variable namespaces (B101), identity providers that may claim invitations (B102), the anchor (B104).

## 5. Proposed next step

**Batch 4.3:** the Keycloak realm, token checks, `/v1/me`, the capability registry and its enforcement, the email theme for M2 and M3. It carries P277, B93, B97, B100, B102, B105, part of B107 and `core.workspace_zone`, and it must map the SQLSTATEs `CS400`, `CS403`, `CS404`, `CS409` and `CS410` to problem types. Size: 2 to 3 days. Not started; it starts on your "go".

## 6. Files created or changed

- `apps/api/src/cellscribe/`: `core/ids.py`, `core/tenancy.py`, `core/db/`, `migrations/` (`env.py`, `script.py.mako`, 73 files in `versions/`), `tests/` (unit tests plus `integration/` with 21 test files and 8 helpers)
- `packages/contracts/`: `openapi/responses.yaml`, `generated/schema.ts`, `test/shapes.test.ts`
- `.github/workflows/ci.yml`
- `infra/env.example` (eight database variable names)
- `docs/implementation/`: ADR 0028, `reviews/4.2/` (this report and `security.md`), `02d-decisions-phase-3-end.md` (§23), `backlog.md` (B97 to B107, B12 updated), `PROGRESS.md`

## Models used

| Work | Model | Reviewed by |
| --- | --- | --- |
| Database layer, migrations, tests (four runs), the review fixes | Opus 5.5 (`backend-builder`) | Main thread reran every check; security review |
| Contract change (P279) | Opus 5.5 (`api-contract-keeper`) | Main thread, contract tests |
| Security review and second review | Opus 5.5 (`security-reviewer`) | Main thread |
| CI job, records, backlog, this report | Sonnet 5.5 (main thread) | Checks rerun |

The main thread ran on Sonnet 5.5, not the Opus 5.5 the project rules name. No Fable consultation.

## Tool directives used

None added. The only one in the repository is the existing `apps/web/src/lib/store/lint-rules.test.ts:1 // @vitest-environment node`.
