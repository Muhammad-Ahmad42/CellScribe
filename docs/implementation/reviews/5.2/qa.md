# Batch 5.2 · QA check (qa-engineer, Sonnet 5.5, 11 Dec 2026)

## Verdict

**PASS, after three small fixes made in 5.2 files during this check.** One blocking defect was found and fixed (parsing inside a transaction, F1). Open: two minor findings and the unfinished seed part (E). Nothing else blocks.

## Review points (brief §8)

| # | Point | Result | Evidence |
| --- | --- | --- | --- |
| 1 | A rejected row leaves `kpi` and `net` unchanged; a mid-file failure leaves no fact and the file `failed`; a retry never writes twice | pass | `test_norm_load.py::test_a_rejected_row_fails_the_whole_file_and_writes_no_fact`, `..._a_failure_in_the_middle_of_a_file_leaves_no_fact_and_the_file_failed`, `..._a_job_run_again_never_writes_twice` |
| 2 | A second source keeps the first source's slots; a replacement clears only its own | pass | `test_norm_merge.py::test_four_sources_merge_into_one_day_and_each_keeps_its_slots`, `..._a_replacement_clears_only_the_replaced_loads_slots_and_supersedes_it` |
| 3 | New tables: forced RLS and cross-workspace tests; definers cs_scheduler only; `merge_slots` cs_app; `current_workspace_basics` cs_app; only `open_transaction` sets `app.workspace_id` | pass | `test_p52_tenancy.py`, `test_p52_functions.py::test_the_definers_are_owned_by_cs_definer_with_a_fixed_search_path_and_scheduler_only`, `..._merge_slots_is_immutable_and_open_to_cs_app_only`, `test_p52_basics.py::test_the_function_is_a_stable_definer_owned_by_cs_definer_for_cs_app_only`, `test_tenancy_rules.py::test_only_the_tenancy_module_sets_the_app_settings` (scans the whole package, seed included) |
| 4a | Limits hold against crafted files | pass | `test_norm_reading.py` (rows, columns, cell length, values, line length, non-text, empty, XLSX refused) |
| 4b | Parsing runs outside the transaction and off the event loop | **was FAIL, fixed** | F1. `test_qa52_parse_outside.py::test_qa52_e4_a_slow_parse_holds_no_open_transaction` failed before the fix (a 12 s parse killed the load) and passes after it. Off the loop: `asyncio.to_thread(read_file ...)` in `check.py` |
| 4c | The write takes under 120 s at 5,000 cells | pass | `test_norm_load_size.py::test_a_day_of_5000_cells_writes_in_under_120_seconds`, run with `CELLSCRIBE_LOAD_TEST=1` (skipped without it); the 30-day hourly case also passed (91.8 s on this machine, the ADR measured 39.7 s) |
| 5a | The score can be recomputed from its stored parts | pass (new) | `test_qa52_health_handover.py::test_qa52_e4_the_stored_score_is_recomputed_from_its_stored_parts` (load and day scores, `reported = usable + outage + incomplete`) |
| 5b | No zone row stamps days in the workspace's zone, else UTC | pass | `test_norm_health.py::test_a_workspace_with_no_zone_row_stamps_days_at_midnight_utc`, `..._in_its_time_zone`, `..._a_zone_change_applies_from_its_day_on...`; `test_p52_basics.py` |
| 6 | A dead-lettered or timed-out load settles the file `attempts_exhausted` with `load.failed` and one `notify:parse_failed:<load>` `{"load_id","event"}` | pass (new) | `test_qa52_dead_letter.py::test_qa52_e4_a_load_that_timed_out_settles_as_attempts_exhausted_with_one_parse_failed_notify` (lock-expiry sweep, then `file_sweep`, then `file_settle`; checks the key, the payload, no `notify:failed:*`, one `load.failed` event, actor `system`); also `test_intake_sweeps.py::test_a_dead_lettered_load_settles_its_file_once_with_one_parse_failed_notify` |
| 7 | A source test leaves `intake.source.version` and its ETag unchanged | pass | `test_settings_source_test_api.py::test_a_test_is_accepted_runs_and_writes_nothing_to_kpi_or_net_or_the_etag` |
| 8a | Steps, events, problem types and statuses match the contract | pass (new) | `test_qa52_contract_routes.py`: 18 operations mounted at the contract's path and method; every response to a missing token, an unknown or malformed ID, a bad limit or cursor has a status the contract declares for that operation and is problem+json; 401 is `/problems/unauthenticated`. Typed problems: `/problems/file-not-reloadable` (409), `/problems/test-running` (409), 412, 428, 413, 415, 422 in `test_norm_reload.py`, `test_settings_*_api.py` |
| 8b | Audit names; audit last in its transaction (B105); `system` actor in jobs | **was FAIL, fixed** | F2. `test_qa52_audit_last.py` (4 tests, 7 flows) failed on three paths before the fixes. Names found: `file.loaded`, `file.failed`, `file.reloaded`, `kpi.updated`, `column_map.saved`, `source.tested`, `topology.imported`, `topology.failed`. `system` actor: `settings_common.AUDIT` and `intake/repository.py` `AUDIT` (`COALESCE(user, 'system')` or `'system'`), asserted in the dead-letter test |
| 8c | Hand-over jobs wait in the queue rather than fail | pass (new) | `test_qa52_health_handover.py::test_qa52_e4_a_loaded_day_below_the_threshold_and_a_failed_load_hand_on_5_6s_notify_jobs`: `analyse`, `alert_check` and `notify` rows have `attempts = 0`, not done, not failed after the workers ran |
| 8d | Job kinds, payloads and keys match ADR 0035 · 31 and 5.6's `notify` table | pass (new) | same test: `analyse:<load>` `{load_id}`, `rollup:<load>` `{load_id, days}`, `alert_check:<day>` `{day}`, `notify:data_health_low:<day>` `{load_id, day, event}`, `notify:parse_failed:<load>` `{load_id, event}`; `report_late` in `test_intake_sweeps.py::test_a_missing_report_enqueues_one_report_late_notify_however_often_it_is_checked`; `map_recompute:<slot>:<version>` in `test_settings_catalogue_api.py` |
| 9 | Normalisation imports only core, integrations and `modules/intake/service.py` | pass (new) | `test_qa52_boundaries.py::test_qa52_e4_normalisation_imports_only_core_integrations_and_intakes_service` (AST scan of all 5.2 files: 17 imports of `intake.service`, nothing else outside core and integrations) |

## SQL that names another module's table

Every table below is named by SQL in `modules/normalisation/`.

- **Own schemas (no finding):** `net.*`, `kpi.*`.
- **Core (no finding):** `core.current_workspace_basics`, `core.job_status` (reads), `audit.event` (the shared audit table), `core.enqueue_job`.
- **Intake, recorded in ADR 0035 · 32:** `intake.file`, `intake.source`, `intake.duplicate` (reads), and `intake.load`, `intake.reject`, `intake.source_health`, `intake.source_test`, `intake.source_test_reject` (written by the load).
- **Beyond the ADR:** one write to `intake.source`. See minor finding M1. No write to `intake.file` or `intake.duplicate` (`test_qa52_e4_normalisation_never_writes_intakes_file_or_duplicate_tables`).

## Findings

### Blocking (fixed here)

**F1. File parsing ran inside an open database transaction.** `load.process` and `source_test_job._read` called `check.inspect_file(session, ...)` inside `async with context.transaction()`, so the parse (in a thread) held a transaction idle. Jobs run as `cs_app`, whose `idle_in_transaction_session_timeout` is 10 s (`core/db/bootstrap.py`, `LOGIN_TIMEOUTS`). Failure scenario: a file whose parse takes more than 10 s (a crafted file near the 1,048,576-row limit) kills the connection, the job fails as `step_error InternalError`, and after the 1, 5 and 30 minute retries the file settles as `attempts_exhausted`. Reproduced with a 12 s parse. Fix: see Fixes.

### Minor (open)

- **M1. Normalisation writes `intake.source`.** `modules/normalisation/source_test_repository.py:47`, `UPDATE intake.source SET last_test = ...`. ADR 0035 · 32 records reads of `intake.source`, not a write. Intake should publish a function in `modules/intake/service.py` that sets `last_test`, and normalisation should call it. Pinned by `test_qa52_boundaries.py::test_qa52_j8_normalisation_never_writes_intakes_source_table` (strict xfail; remove the marker when fixed).
- **M2. A dead-lettered load gets no `analyse:<load>` job.** `normalisation/handover.failed` enqueues `analyse` and `notify:parse_failed` for a failed load, and `briefs/5.3.md` says `analyse` follows "a loaded or a failed load". `intake/sweeps.file_settle` (the dead-letter path) enqueues only `notify:parse_failed`. Intake cannot import normalisation, so the choice is for the orchestrator: have intake enqueue `analyse` too (a plain string kind), or accept that 5.3 never sees a timed-out load.
- **M3. Limits allow a very large stage.** `Limits.max_values = 50_000_000` stages three `double` arrays plus a reason array per KPI column in memory (about 1.2 GB at the limit). Not a defect against the brief; worth a smaller value or a streaming read before 5.9 (hourly facts).
- **M4. Dead-letter timing.** `file_sweep` runs once a minute, and core's retries wait 1, 5 and 30 minutes, so a stuck load settles about 36 minutes after its last attempt. Matches the brief; noted for E3's copy.

## Fixes made (5.2 files, all small)

1. `modules/normalisation/check.py`: `inspect_file` and `check_file` now take a transaction opener (`Transaction`, the job context's `transaction`) instead of a session. The file is read in a thread with no transaction open, then a short transaction reads the known cells and the zone's today. `load.py` (`process`) and `source_test_job.py` (`_read`) pass `context.transaction`. No other caller exists (`service.check_file` is exported but unused outside).
2. `modules/normalisation/catalogue.py` (`_apply`): the formula-change `enqueue` now runs before the `kpi.updated` audit event.
3. `modules/normalisation/maps.py` (`save_column_map`): the response is assembled before the `column_map.saved` audit event.
4. `modules/normalisation/source_test_job.py` (`_settle`) and `topology_job.py` (`_import`, `_fail`): `job_progress` now runs before the `source.tested`, `topology.imported` and `topology.failed` audit events.

After the fixes the 5.2 settings, load and source-test tests pass (see the numbers).

## Tests added (all named `test_qa52_*`)

| File | Tests | Kind |
| --- | --- | --- |
| `apps/api/src/cellscribe/tests/test_qa52_boundaries.py` | 4 (one strict xfail, M1) | unit |
| `apps/api/src/cellscribe/tests/integration/test_qa52_audit_last.py` | 4 | integration |
| `apps/api/src/cellscribe/tests/integration/test_qa52_dead_letter.py` | 1 | integration |
| `apps/api/src/cellscribe/tests/integration/test_qa52_health_handover.py` | 2 | integration |
| `apps/api/src/cellscribe/tests/integration/test_qa52_parse_outside.py` | 1 (takes 12 s by design) | integration |
| `apps/api/src/cellscribe/tests/integration/test_qa52_contract_routes.py` | 1 + 18 + 10 parametrized = 29 | integration |
| `apps/api/src/cellscribe/tests/integration/qa52_trace.py` | helper: records each transaction's SQL | helper |

No dependency was added. No test was weakened.

## Not covered or not checked

- **Acceptance criteria with no test:** none found among the §8 points. Screens E4, J6 and J8 are web screens built in the web batches; 5.2 is API only, so the screen IDs appear in the test titles as the screen each API serves.
- **Part E (seed):** its state on the board is "running". `apps/web` seed tests and `seed:check` pass and `test_seed*.py` pass, but I did not review the seed as finished work.
- **XLSX:** reading is waiting for the user's yes on the packages (ADR 0035 · 6); tests confirm the refusal, nothing more.
- **Accessibility, visual, flow tests:** not in scope (no web screens in 5.2).

## Check numbers

| Suite | Passed | Failed | Skipped | Other |
| --- | --- | --- | --- | --- |
| `uv run ruff check .` | clean | | | |
| `uv run ruff format --check .` | 636 files formatted | | | |
| `uv run mypy .` | no issues, 635 files | | | |
| `uv run pytest -q -m "not integration"` | 662 | 0 | 0 | 2 xfailed (5.1's B133 and M1) |
| `uv run pytest -q -m integration -p no:cacheprovider` | 774 | 0 | 1 (the opt-in load test) | 185.7 s |
| `pnpm exec vitest run src/dev/seed` | 5 (2 files) | 0 | 0 | |
| `pnpm run seed:check` | 2 | 0 | 0 | |
| `node scripts/checks/run-checks.mjs --all` | 0 problems on 8,775 files | | | |

Before my changes the database suite was 737 passed, 1 skipped (the opt-in load test); the 37 new cases are mine. The 5,000-cell test also passed with `CELLSCRIBE_LOAD_TEST=1`.

Tool directives (`--directives`) in the repository: `# noqa: S314` (`intake/macros.py:33`), `# noqa: S603` (`tests/integration/test_processes.py:38`, `tests/test_security51_edge_planted_results.py:23`), `# type: ignore[arg-type]` (`tests/test_quarantine_qa_units.py:57`, `tests/test_sources_qa_rules.py:28`), `// @vitest-environment node` (`apps/web/src/lib/store/lint-rules.test.ts:1`), and the shebang of `infra/postgres/initdb/10-keycloak.sh`. All belong to earlier batches. **5.2 adds none**, and my new test files hold none.

Code rules: no file in `modules/normalisation/` is over 200 lines (largest: `source_test_repository.py`, 193); my test files are under 250 lines (largest 138); the rule checks report 0 problems.
