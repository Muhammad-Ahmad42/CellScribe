# Batch 5.1, gate 1: migrations p51_01 to p51_07 (and the new p51_08)

Verdict: **pass after two fixes, both in the new migration `p51_08_file_rule_sizes.py`** (p51_01 to p51_07 are untouched). Everything was proven on throwaway Testcontainers databases (the pinned PostgreSQL image, one scratch database per test); no other database or container was touched.

## What failed and how it is fixed

1. **`core.defer_job` crossed workspaces.** As `cs_app` in workspace A, `defer_job(<B's job>, <B's worker>, <B's lock token>, 60)` returned true and changed B's job: the function runs as `cs_definer` (which bypasses row-level security) and, like `set_job_step` and `release_job`, filtered only by worker and lock token, with no workspace test. p51_06 therefore did not meet "cannot touch another workspace's job". `p51_08` replaces the function with `workspace_id IS NOT DISTINCT FROM core.current_workspace()` added (platform jobs have a null workspace and a scheduler session none, so they still match). Owner, grants and `search_path` are kept; its downgrade restores p51_06's body. The worker already defers inside the job's own workspace transaction, so the runtime path is unchanged (full job suite passes). The older job functions (`set_job_step`, `release_job`, `heartbeat_job`, `finish_job`) have the same shape and were not in scope; they are guarded only by the secret lock token. Recommend the same one-line filter in a later migration.
2. **The size check in `p51_08` first did nothing to existing rows.** `file_rule` is under forced row-level security and its owner `cs_owner` has no policy, so a bare `UPDATE` in a migration touches zero rows and the new check would fail on any workspace holding old values. `p51_08` switches `FORCE ROW LEVEL SECURITY` off for the one UPDATE and on again, all in the migration's transaction. Found by the round-trip test.

## p51_08 (new)

Narrows `intake.file_rule.max_bytes` to `IN (5000000, 10000000, 25000000, 50000000)` (the contract's `AttachmentSize`), first rounding any existing value down to the nearest of those (minimum 5,000,000; the row audit records each change). Downgrade restores `BETWEEN 1 AND 52428800` and the p51_06 `defer_job`. The generic sample builder `tests/integration/samples.py` now reads a numeric `IN` list (it only knew quoted ones), so `test_isolation` and `test_config_audit` still insert a valid sample row.

## Checks

| # | Check | Command and actual result |
|---|---|---|
| 1 | Ordering | `pytest -m integration test_intake_migrations.py::test_the_chain_runs_from_p44_13_to_one_head`: one head `p51_08`; chain p44_13, p51_01 to p51_08, each `down_revision` the one before. Pass |
| 2a | Each step up and down alone | `test_every_step_applies_and_rolls_back_alone`: from p44_13, each of the 8 steps up, down 1, up. Pass (the existing `test_each_step_rolls_back_alone` covers the whole chain from base) |
| 2b | Whole chain with rows | `test_the_whole_chain_round_trips_with_rows_present`: at p44_13 a message, attachment, file, load and three `file_rule` rows (52,428,800, 30,000,000 and 1,000 bytes, version 3); up to head (sizes become 50,000,000, 25,000,000, 5,000,000; `version` column gone); then a file with `replaces_load_id`, `job_id` and `failure_trace`, a rule set at version 4, a masked message, an infected attachment; down to p44_13 (no error, the file, message and attachment rows survive, `file_rule.version` is back, the rule-set table is gone); up again. Pass. Downgrade drops the new columns' contents and the rule set by design |
| 3 | Schema | `test_intake_schema.py` (5 tests): every new column's type, nullability and default from `information_schema`; the FK `(workspace_id, replaces_load_id)` to `intake.load`; `source_one_upload` (unique, `WHERE kind = 'upload'`); `file_by_job`; the verdict list is exactly the six values and `bogus`, `Allowed` and empty are refused; threat name only with `infected` and only the allowed characters up to 128; `body_masked` 20,000 accepted and 20,001 refused; subject 998, from_name 256, envelope_to 3 to 254; `job_id` 0 and bad `failure_trace` refused; a second upload source in one workspace refused (many mailbox sources allowed); `replaces_load_id` to another workspace's load refused; rule-set version 0 and a second row per workspace refused. Pass |
| 3b | Size check | `test_the_size_check_follows_the_contract_and_the_old_one_returns`: 5, 10, 25 and 50 MB accepted; 52,428,800, 25,000,001, 1 and 0 refused; after downgrading to p51_07 52,428,800 is accepted again. Pass |
| 4a | Forced RLS and policy | `test_intake_tenancy.py::test_forced_row_security_and_the_tenant_policy`: `relrowsecurity` and `relforcerowsecurity` true and a `tenant_isolation` policy (USING and WITH CHECK on `core.current_workspace()`, role `cs_app`) on `file_rule_set`, `file`, `mail_message`, `attachment`, `file_rule`; `cs_app` has SELECT, INSERT, UPDATE and no DELETE on the rule set. Pass |
| 4b | Cross-workspace as `cs_app` | `test_a_workspace_never_reads_or_writes_anothers_rows[table]` (5 tables): with A set, B's rows count 0, A's count 1, no workspace set counts 0, an UPDATE of B's rows changes 0 rows and B's row is intact; `test_inserting_into_another_workspace_is_refused`: own insert 1 row, B's insert SQLSTATE 42501, DELETE on the rule set 42501. Pass |
| 4c | `core.job_subjects` | `test_job_subjects_returns_only_the_current_workspaces_jobs`: given A's and B's job IDs as A returns only A's job with only the `*_id` UUID payload keys (`name`, a non-UUID `load_id` and an upper-case key dropped); B's ID alone returns nothing; no workspace returns nothing; 202 IDs returns nothing; `cs_support` is refused. Pass |
| 4d | `core.defer_job` | `test_defer_job_touches_only_the_callers_own_locked_job`: **failed first** (see above); now B's job with B's right worker and token returns false and is unchanged; own job with a wrong worker or token returns false; the right call returns true, gives back one attempt, clears the lock and sets `run_after` ahead; a repeat returns false. Pass |
| 5a | Grants and definers | `test_the_grants_and_definer_settings_of_the_new_functions`: `job_subjects`, `defer_job`, `purge_message_text` are owned by `cs_definer`, security definer, `search_path=pg_catalog, core, pg_temp`, no PUBLIC entry in the ACL, EXECUTE for exactly `cs_app`; `cs_app` and `cs_scheduler`; `cs_scheduler` (and nobody else, among `cs_app`, `cs_support`, `cs_scheduler`, `cs_operator`, `cs_migrator`). Pass |
| 5b | Purge | `test_intake_purge.py`: in a scratch database 10,001 old messages in one workspace, one old in a workspace with `retention_hold`, one recent; `cs_scheduler` calls return 10000, 1, 0; the held and recent text stay; `body_removed_at` is set on cleared rows; two `retention.purged` platform events; `cs_app`, `cs_support` and `cs_operator` get "insufficient privilege". Pass |
| 6 | Audit | `test_one_version_for_the_rule_set_and_row_audit`: an insert and an update of `intake.file_rule_set` write `intake.file_rule_set.insert` and `.update` events targeting `intake.file_rule_set:<workspace>`; the trigger `file_rule_set_row_audit` is the only one on the table; `file_rule_row_audit` still exists. Pass |
| 7 | Failure leaves nothing | `test_a_step_that_fails_part_way_leaves_nothing`: a scratch copy of the migrations folder with `SELECT 1 / 0` added to p51_04 (the real file is untouched); upgrading from p44_13 raises "division by zero" and afterwards the version is still p44_13, there is no `verdict`, no `job_id` and no rule-set table (Alembic runs the whole upgrade in one transaction, so the earlier p51_01 to p51_03 steps are undone too). Pass |

Gates: `uv run ruff check .` clean, `uv run ruff format --check .` 327 files formatted, `uv run mypy .` no issues in 326 files, `uv run pytest -q -m "not integration"` 271 passed, `uv run pytest -q -m integration` 280 passed (80 s), `node scripts/checks/run-checks.mjs` on the new and changed files 0 problems. No container was left running.

## Tests added

`tests/integration/test_intake_migrations.py` (5), `test_intake_schema.py` (5), `test_intake_tenancy.py` (11 including the 5 per-table cases), `test_intake_purge.py` (1), helper `migration_tools.py`; `samples.py` changed as above. The existing `test_intake_files_api.py::test_job_subjects_reads_only_the_current_workspace` was left as it was.

## For the builders and the user

- `p51_08` must be applied before anything writes `file_rule`: values must be exactly 5, 10, 25 or 50 million bytes; run 3's `replaceFileRules` should map the contract enum straight to them.
- A migrated database that already holds two `upload` sources in one workspace would fail `p51_02`'s unique index (nothing in the repository creates them; a fresh or seeded database is fine). The index is created without a backfill, as ADR 0033 decision 2 says.
- `cs_support` can read `intake.mail_message` (including the new `body_masked`) while a support grant is active, through the table's usual support policy; the brief says masked text goes only to people who may release. The API must not expose it to support; if the user wants it closed in the database too, that is a column-level REVOKE in a new migration (not done: not in the brief's checks).
- Existing `file_rule` rows lose their `version` column in p51_05 and no `file_rule_set` row is made for them; the service must treat a missing rule-set row as version 1 and create it on first write.
- `p51_05` and `p51_07` need no change.

## Follow-ups (p51_09), 11 Dec 2026

Migration `apps/api/src/cellscribe/migrations/versions/p51_09_job_guards.py` (revision `p51_09`, down_revision `p51_08`, SQL only).

What changed:

- `core.set_job_step`, `core.release_job`, `core.heartbeat_job` and `core.finish_job` now carry `workspace_id IS NOT DISTINCT FROM core.current_workspace()` in the row filter, the same as `defer_job` since p51_08. The bodies come from `p44_01` and `mvp2_03` (no later migration redefines them; grep found none) through `edited_function`; each gets the one added condition and nothing else. They are `CREATE OR REPLACE`, so signature, return type, owner `cs_definer`, `search_path = pg_catalog, core, pg_temp`, the closing to PUBLIC and the grants stay as they were. The downgrade replaces them with the earlier bodies read back from those migrations. A tenant login with workspace A set has no effect on a job of B or on a platform job; a platform job answers only when no workspace is set (the platform worker's login).
- `cs_support` loses its table-level SELECT on `intake.mail_message`; it gets a column-level SELECT on every column except `body_masked`, listed from the catalogue when the migration runs. The row policy `support_read` is unchanged. The downgrade revokes and restores the table-level grant.

Checks (throwaway PostgreSQL from the harness; a scratch script outside the repository, not kept):

| Check | Result |
|---|---|
| Up to p51_08, up to head, down to p51_08, up again | Version `p51_09` at the end. Function bodies (md5), owner, security definer, `proconfig` and ACL of the five job functions after the downgrade equal those at p51_08; after the second upgrade equal those after the first. Four bodies changed (set_job_step, release_job, heartbeat_job, finish_job); `defer_job` untouched. Owner `cs_definer` throughout |
| Support privileges | At p51_08: table SELECT true, `body_masked` true. At p51_09: table SELECT false, `body_masked` false, `subject` and `id` true. After the downgrade: all true again |
| `test_job_guards.py` (22 tests) | Per function: tenant A leaves B's job unchanged, leaves a platform job unchanged; the scheduler with no workspace leaves a workspace job unchanged; the job's own workspace gets `true` and the row changes; the scheduler reaches a platform job. Support: `SELECT id, subject, received_at` returns the row, `SELECT body_masked` and `SELECT *` give 42501, another workspace shows nothing. 22 passed |
| `test_rate_limits.py` (6 tests) | Under the limit allowed and counted; at the limit refused with `retry_after` in 1 to 86400; a refused take leaves the count at the limit; the stored bucket has no subject text; separate subjects count apart; 20 concurrent takes (separate `cs_app` connections) on a limit of 5 allow exactly 5 and store 5. 6 passed. No fault found in `core/rate_limits.py`; it was not changed |
| `ruff check .`, `ruff format --check .`, `mypy .` | clean; 346 files formatted; no issues in 345 files |
| `pytest -q -m "not integration"` | 280 passed |
| `pytest -q -m integration` | 304 passed, 4 failed (the four below; none is in the new files) |
| `node scripts/checks/run-checks.mjs` on the three files | 3 files checked, 0 problems |

Existing tests the guard breaks (they were written for the old behaviour; fixing them is not in my files):

- `test_intake_migrations.py::test_the_chain_runs_from_p44_13_to_one_head` asserts the head is `p51_08`; it must say `p51_09`.
- `test_jobs.py::test_one_claim_wins_and_only_the_lock_holder_finishes` and `::test_a_failure_backs_off_then_dead_letters` call `heartbeat_job` and `finish_job` as `As()` with no workspace on a workspace job; they need `As(workspace=...)` for those calls.
- `test_job_runtime.py::test_a_graceful_stop_releases_the_job_with_its_attempt_back` calls `repository.release` inside `open_transaction(pool, workspace_id=None, ...)` on a workspace job; it needs the claimed job's workspace (as `worker.py` does).

Risks and notes:

- Any later column added to `intake.mail_message` needs its own `GRANT SELECT (column) ... TO cs_support`; support does not see it otherwise. That is the intent for masked text, but a new column support should read must be granted in its migration.
- `has_table_privilege('cs_support', 'intake.mail_message', 'SELECT')` is now false; use `has_column_privilege`. `SELECT *` as support is refused.
- Every caller of the five functions must run in the job's own workspace: the worker, the heartbeat and the context do already; code that calls them with no workspace set on a workspace job now gets `false`.


## p51_10, 11 Dec 2026

What changed:

- `intake.hold` check `hold_reasons` is dropped and recreated with the full `HOLD_REASONS`, which now ends `unknown_type`, `scan_unavailable`. The migration builds the old list from `HOLD_REASONS` without `scan_unavailable`. The downgrade restores the old check inside a block that turns a violation into the error "cannot roll back p51_10: a hold has the reason scan_unavailable" (SQLSTATE 23514); the migration role cannot see rows under forced row security, so the check itself finds the rows. The failed downgrade leaves the schema as it was (transactional DDL).
- Unique partial index `source_one_per_mailbox` on `intake.source (workspace_id, mailbox_id) WHERE kind = 'mailbox'`. Upload sources keep their own `source_one_upload`. The upgrade fails if a workspace already has two mailbox sources for one mailbox.
- `mvp8_03` reads `HOLD_REASONS`, so a fresh database gets `scan_unavailable` already at `mvp8_03`; `p51_10` then recreates the same check. The end state is the same.

Checks (throwaway PostgreSQL from the harness):

| Check | Result |
|---|---|
| `test_p51_10.py` (4 tests) | `scan_unavailable` accepted; unknown code and empty list refused; second mailbox source for one mailbox refused, another workspace allowed; upload source and mailbox source coexist; downgrade with a `scan_unavailable` hold fails with the clear error, after deleting the hold it succeeds and the code is then refused; upgrade again works |
| `test_intake_migrations.py` with `p51_10` in STEPS | each step applies and rolls back alone; whole chain up, down, up |
| `test_intake_*.py`, `test_isolation.py`, `test_p51_10.py` | passed (42 passed with the contract test below) |
| `ruff check`, `ruff format`, `mypy`, `run-checks.mjs` | clean |

Open: `tests/test_gate_contract.py` fails until `packages/contracts/openapi/schemas/hold-reason.yaml` lists `scan_unavailable` (it already failed on `ORDER` in the gate code; the contract keeper adds it). It compares the contract enum with `HOLD_REASONS`, so it passes once the enum matches.


## p51_11, 11 Dec 2026

What changed:

- `cs_support` loses SELECT on `intake.mail_message.headers`, as p51_09 did for `body_masked`. The migration revokes the table grant and grants every other column by name (read from the catalogue). The downgrade restores the p51_09 state: every column except `body_masked`.
- Reason: `headers` held the raw Subject, From and Sender values, which the gate masks elsewhere.

Checks (throwaway PostgreSQL from the harness):

| Check | Result |
|---|---|
| `test_intake_migrations.py` with `p51_11` in STEPS | each step up and down alone; whole chain up, down to the start, up: passed |
| `test_p51_11.py` (2 tests) | support reads every column except `body_masked` and `headers`; down to `p51_10` gives `headers` back, up takes it again: passed |
| `test_security51_support_headers.py::test_security51_support_cannot_read_the_headers_column` | passed |
| `ruff check`, `ruff format`, `mypy`, `run-checks.mjs` | clean |

Risks and notes:

- The first test of that security file (stored headers keep no subject or sender) depends on the hook parser fix, not on this migration.
- Any later column support should read needs its own `GRANT SELECT (column)`.
- Existing rows keep their raw header values; the grant hides them, the hook fix and the purge function stop them being kept.
