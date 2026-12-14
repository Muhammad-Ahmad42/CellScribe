# Batch 5.3 migration gate (part A)

Verdict: pass. Six migrations chain on `p52_09` to one head, `p53_06`. Each applies and rolls back alone, the whole chain goes up, down to `p52_09` and up again with rows present, and a step that fails part way leaves nothing. Checked on throwaway Testcontainers databases only.

## Migrations

| Revision | Changes |
|---|---|
| `p53_01_run_detail` | `analysis.run` gains `version` bigint NOT NULL default 1 (check > 0), `cell_count` integer NOT NULL default 0 (check >= 0), `job_id` bigint null. New `analysis.run_load` (workspace_id, run_id, load_id), primary key of all three, keyed to `analysis.run` and `intake.load` in the same workspace, index on (workspace_id, load_id). New `analysis.run_step` (workspace_id, run_id, key, state default `waiting`, started_at, finished_at, figure jsonb, warnings jsonb array default `[]`, failure jsonb, done_by_load default false), primary key `run_step_once` (run_id, key), checks for the eight contract keys, the five contract states, warnings an array, and finished not before started. |
| `p53_02_issue_snapshot` | `analysis.issue` gains `band_low`, `band_high`, `baseline_days`, `gap`, `lowest_in_days` (0 to 90), `failed`, `attempts`, `users` (bigint, >= 0), their reason texts `failed_missing`, `attempts_missing`, `users_missing` (non-empty), `severity_reason`, `not_enough_data` (default false), `group_id` keyed to `analysis.episode_group` in the same workspace. Indexes `issue_by_run_rank` (workspace, run, rank) and `issue_by_run_severity` (workspace, run, severity, rank). |
| `p53_03_cause_type` | `analysis.cause_type` (id, workspace_id, code, family of the eight, name, position, retired_at, version), unique (workspace_id, code) and (workspace_id, id). |
| `p53_04_group_detail` | `analysis.episode_group` gains `site_count` (> 0, default 1), `kpi_slots` smallint[] default empty, `family` (the eight, null), `confidence_pct` (0 to 100, null). |
| `p53_05_kpi_impact` | `kpi.definition` gains `impact_unit` (`failed`, `drops`, `users` or null), `attempt_noun` NOT NULL default `attempts` (non-empty), `user_note` (null or non-empty), `users_slot` keyed to the same workspace's (workspace_id, slot). |
| `p53_06_load_run_view` | View `analysis.load_run` (`load_id`, `run_id`, `state`, `started_at`) over `run_load` joined to `run`, `WITH (security_invoker = true)`. |

## Grants

- The three new tables go through `secure_tenant_table`: forced row-level security, policy `tenant_isolation` on `workspace_id = core.current_workspace()` for `cs_app`, SELECT, INSERT, UPDATE and DELETE for `cs_app`, SELECT for `cs_support` through the `support_read` policy. `cs_scheduler` and `cs_operator` have nothing.
- `analysis.load_run`: SELECT to `cs_app` and `cs_support`; nothing else. It carries no `workspace_id`; the invoker's rights apply the underlying tables' policies. It is not updatable (an insert answers 55000).
- No definer function was added.

## Choices

- The view is its own step, `p53_06`, so `p53_01` holds tables only.
- `attempt_noun` is NOT NULL with default `attempts` because the contract requires a non-empty string; existing rows get the default. Part B may overwrite it.
- Reason texts for the three counts are three columns, since each count has its own `missing_reason`.
- `run_step` has no surrogate id; (run_id, key) is its key.
- No row-audit trigger on `cause_type`: the other catalogue tables (`fault_signature`, `kpi.definition`) have none, and `ROW_AUDITED` lists none of the analysis tables.
- No transition checks between step states; the job owns that.
- `run_load` and `run_step` keep the default full privileges so cancel can delete results and a step can be replaced on retry.

## Notes for builders

- `run.version` and `run_step` rows are not bumped by any trigger; the job and the routes must bump `version`.
- A `kpi.definition` write by `cs_app` of `users_slot` must name an existing slot of the workspace (foreign key).
- The head tests in `test_p52_migrations.py` and `test_intake_migrations.py` now expect `p53_06`.
- A later step that adds a table with `workspace_id` must add it to `test_isolation.py`; `SAMPLE_OVERRIDES` needed no new entry (every new table's sample row builds from its checks).

## Tests added

`tests/integration/test_p53_migrations.py` (chain, each step alone, up-down-up with rows, a failed step), `test_p53_schema.py` (checks, defaults, uniqueness), `test_p53_tenancy.py` (RLS, grants, the view, cross-workspace refusals), helper `p53_tools.py`. Added the three tables to `test_isolation.py`.

## p53_07

`p53_07_load_run_view_detail` widens `analysis.load_run` with `CREATE OR REPLACE VIEW`, columns appended: `finished_at`, `issues_all`, `issues_critical`, `issues_major`, `issues_minor` (integers, null unless the run is `done`; a done run with no issues counts 0). Still `security_invoker = true`, SELECT to `cs_app` and `cs_support`. The counts come from a lateral aggregate on `analysis.issue` joined on `workspace_id` and `run_id`; the plan uses `issue_by_run_severity` (bitmap index scan, no sequential scan of `issue`, with 2000 issues in each of two workspaces, planner defaults). The downgrade drops the view and recreates p53_06's definition and grants (a view cannot lose columns in place).

Tests: `test_p53_load_run_detail.py` (done counts, running nulls, done with none, other workspace not counted, down to p53_06 and up, EXPLAIN); the head is now `p53_07` in the p52 and intake migration tests, the p53 chain test and the view column test.

