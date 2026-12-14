# Batch 5.2, migration gate: p52_01 to p52_08

Verdict: **pass**. Proven on throwaway Testcontainers databases only. Head is `p52_08`, chained on `p51_11`.

## Migrations

| Step | Change |
|---|---|
| p52_01 | `intake.load` gains `slots smallint[]`, `failure_code`, `slash_zero`, `nil`, `columns_unmapped` (counts NOT NULL default 0). File and load failure checks gain `type_not_allowed` and `archive_limits`. Downgrade maps the two new file codes to `format_not_recognised` (row security forced off for that one UPDATE, as in p51_08) |
| p52_02 | `kpi.cell_day.why smallint[]` (elements 1 to 4 or NULL); `kpi.merge_slots(anyarray, anyarray, smallint[])`, immutable SQL, EXECUTE to `cs_app` only; slot `s` is array index `s` |
| p52_03 | `kpi.load_row` (workspace, load, cell, day timestamptz, file_row), key (workspace, load, cell, day), cs_app SELECT and INSERT |
| p52_04 | `intake.source_test` and `source_test_reject` (cascade); unique running index per source; cs_app writes the reject columns except `id` |
| p52_05 | `net.topology_import` and `net.topology_reject` (seven codes); same column-grant rule on `id` |
| p52_06 | `intake.duplicate`, unique (workspace, duplicate_of, request_key), via upload or mailbox |
| p52_07 | cs_scheduler purges: `intake.purge_duplicates` (90 d), `intake.purge_source_tests` (30 d), `core.purge_topology_rejects` (90 d), `core.purge_load_rows` (a row goes when its month ends before now minus the `cell_day` retention in `core.partition_allow_list()`, 5 years). Holds skipped, 10,000 rows a call |
| p52_08 | `intake.due_report_checks()` and `intake.stalled_files()` for cs_scheduler |
| p52_09 | `core.current_workspace_basics()`: see below |

## Checks (all run)

- `uv run pytest -q -m integration src/cellscribe/tests/integration/*p52*.py`: 48 passed. Full integration suite: 640 passed.
- Chain, each step up/down/up, whole chain with rows down to p51_11 and up, a failing step leaving nothing: `test_p52_migrations.py`.
- Schema and checks: `test_p52_schema.py`. Tenancy, grants, cross-workspace: `test_p52_tenancy.py` and `test_isolation.py`.
- merge_slots, definer owner, search path, grants: `test_p52_functions.py`. Purges: `test_p52_purge.py`. Sweeps: `test_p52_sweeps.py`.
- `ruff check`, `ruff format`, `mypy` clean; `run-checks.mjs` 0 problems.

## For the builders

- Zone and due time: for each source and each of the days UTC date -3 to +1, the zone is the latest `core.workspace_zone` row with `effective_on` on or before that day, else `core.workspace.time_zone`, else UTC; due = day + `usual_arrival` + 30 min in that zone. A check is enqueued when due is past, less than 24 h old, and the day is not before the source's creation day. An unknown zone skips that source only.
- cs_app cannot insert the `id` of the two reject tables (p3_22 rule): insert the other columns.
- `intake.source_test` also holds `draft_columns` (the draft map the job reads), `file_id`, `file_name`, `result` jsonb, `created_by`.
- Added grants: `cs_definer` SELECT on `intake.source`, `intake.file`, `core.workspace_zone`; EXECUTE on `core.partition_allow_list()`.

## p52_09 workspace basics

A job runs as cs_app with `app.workspace_id` and no `app.user_id`, so the `workspace_read` policy hides `core.workspace` from it. `core.current_workspace_basics()` is a STABLE SECURITY DEFINER function (owner `cs_definer`, `search_path = pg_catalog, core, pg_temp`, EXECUTE closed to PUBLIC and granted to `cs_app` only). It takes no argument and returns at most one row, for `core.current_workspace()`: `time_zone text`, `data_health_threshold numeric`, `stale_after_hours numeric` (the last two NULL unless the setting is a JSON number). No workspace set gives no row. Used by `core/zones.py` (`ZONE_ON`), `health_repository.THRESHOLD` and `read_repository.SETTINGS`, with `COALESCE` defaults of 80 and 26 kept in the queries. Tests: `test_p52_basics.py`; the zone test in `test_norm_health.py` is no longer an expected failure. Downgrade drops the function.
