# ADR 0035 · Normalisation (batch 5.2)

- **Status:** proposed. It was built on auto at the user's instruction of 10 Dec 2026, so every choice below is the recommended option of `briefs/5.2.md`, recorded as proposed.
- **Date:** 11 Dec 2026.
- **Scope:**
  - the load job, column maps, data health, the KPI catalogue, source tests and the site list;
  - the screens E4, J6 and J8, and the reads that D1, E2 and J7 make (10b §2);
  - the work ran by ADR 0034: wiring, a migration gate, a contract gate, then parts A to E, then a QA check.
- **Packages:** none added.
  - Reading XLSX files waits for the user's yes on openpyxl 3.1.5, et-xmlfile 2.0.0, defusedxml 0.7.1 and types-openpyxl (decision 6).
  - Until then, an XLSX load fails as `file_unreadable`, and an XLSX site list fails as `xlsx_not_supported`.

## Decisions from the brief (all proposed)

1. **Health formula (B14):** the provisional formula of brief §4. Its parts and the alarm level used are stored in `intake.load.health_parts` and `intake.source_health.parts`, so the formula can change without a migration.
2. **Cells missing from the site list:**
   - A cell is created on first sight, with its RAT from the map's vendor pack and `first_seen` and `last_seen` from the row's day.
   - `unknown_cell` stays for a row with no cell name, or a new cell when no pack knows the RAT (detail `new_cell`).
3. **Rejected rows:** strictly all or nothing. Any reject fails the file as `rows_rejected`, and the first 10,000 rejects are stored.
4. **Superseding:**
   - For each cell, day and slot, the newest load's value wins.
   - A load is marked superseded only when every value it held is covered by newer loads.
5. **Source test results:** `intake.source_test` and its rejects, kept 30 days. The copy of the last test on the saved map is kept in `intake.source.last_test`, in the `SourceTest` shape.
6. **XLSX reader:** openpyxl with defusedxml, waiting for the user's yes.
7. **`partial` on `last_file.state`:** a load with `columns_unmapped` above 0. The day's PartialMark is separate.
8. **Late reports and stalled files:** one platform sweep a minute, `file_sweep`. It calls `intake.due_report_checks()` and `intake.stalled_files()` (cs_scheduler only), which enqueue `expected_report_check` and `file_settle`.
9. **Retention:**
   - duplicate records, 90 days;
   - test results, 30 days;
   - site-list rejects, 90 days;
   - `kpi.load_row`, as long as its day's facts.
   - The purges are `intake.purge_duplicates`, `intake.purge_source_tests`, `core.purge_topology_rejects` and `core.purge_load_rows`, in the `purge` kind's list.
10. **Load lists:** both `/loads` and `/load-days` stay (P191).
11. **Day score:** combined at read time.
12. **Load test (B16):** run now, on demand (`CELLSCRIBE_LOAD_TEST=1`).
    - A 5,000-cell day loads in 0.59 s.
    - 30 hourly days at 5,000 cells (3.6 million rows) load in 39.7 s.
13. **Write time:** the 120 s limit stays, since the load test passed under it.
14. **Type refusals:** `type_not_allowed` and `archive_limits` are new failure codes on files and loads (ADR 0033 question 2, option b).
15. **Impact fields on `kpi.definition`:** 5.3 adds them in `p53_05`.

## Database (`p52_01` to `p52_09`, each with a downgrade)

16. `p52_01`: `intake.load` gains `slots smallint[]`, `failure_code`, `slash_zero`, `nil` and `columns_unmapped`. The failure checks gain the two type codes.
17. `p52_02`: `kpi.cell_day` gains a reason per missing value (`why`).
18. `p52_03`: the lineage table `kpi.load_row`, holding the file row for each load, cell and day.
19. `p52_04`: `intake.source_test` and `intake.source_test_reject`. A unique index on the source where the state is `running` gives the 409.
20. `p52_05`: the site-list import and its rejects.
21. `p52_06`: the duplicate record, `intake.duplicate`.
22. `p52_07`: the four purges.
23. `p52_08`: the two sweep functions. `kpi.merge_slots` takes the slot as the array index.
24. **`p52_09` (found at integration).**
    - The problem: a job runs as `cs_app` with a workspace and no user, so the `workspace_read` policy hides `core.workspace` from it. Days were stamped in UTC, and the health threshold and stale hours fell back to their defaults.
    - The fix: `core.current_workspace_basics()`, a definer that is STABLE, takes no argument and is executable by `cs_app` only. It returns the current workspace's zone, health threshold and stale hours, or no row when no workspace is set.
    - Callers apply the defaults (80 and 26) themselves.
    - Any later job-side read of `core.workspace` must go through this function or another definer.

## Contract (gate)

25. All twelve contract items were taken, none of them breaking:
    - a new 409, `/problems/file-not-reloadable`;
    - 422s with a pointer per row for saveColumnMap (`ColumnMapRefused`) and per field for updateKpiSetting (`KpiSettingRefused`);
    - `MissingCode` gains `not_a_number`;
    - `cells.expected` becomes nullable (null when the workspace has no `net.site`);
    - the reject texts changed.
    - Test and import jobs report on resource `job` (B124's API side).

## Code

26. **Wiring (orchestrator):**
    - `core/zones.py` is shared by intake, normalisation and later batches. It holds the zone in force per day, the days a zone changed, a local day's start in UTC, and the local day of a moment.
    - `modules/normalisation/staging.py` holds the types shared between the parts.
    - The routers and the empty kind lists.
    - `tests/test_job_rules.py` now compares the schedule with every registered platform kind.
27. **Intake side (part A):**
    - `begin_load`, `must_wait`, and `settle_file(session, file_id, FileOutcome)`, which also settles the open load.
    - `audit_file_settled`, `loads_for_days`, `load_origin`, `file_expectations` and `record_duplicate`.
    - At integration, `set_file_job`, so a reload shows its job on E3.
    - The sweeps, the duplicate record (audited `file.duplicate_refused`), and the sources' `last_test`, `partial` and stale marks.
28. **Reading and maps (part B):**
    - `read_file` reads CSV only for now, with limits on rows, columns, cell length, values and line length.
    - `match_pack` finds a vendor pack, and `check_map` applies J8's rules.
    - The map repository. A source's first file is matched to the provisional `huawei_nr_daily` pack, which creates map version 1 and gives new KPIs their slots. Slots are never reused.
29. **Load, health and reads (part C):**
    - The file is parsed in a thread, outside any transaction.
    - The write is one transaction under the workspace's advisory lock. In order: the 5,000-row merges, `kpi.load_row`, superseding, health for each source and day, the hand-overs, then the audit event last (B105).
    - A write error rolls back. A second short transaction then settles the file as failed.
    - Six load routes, including loadFileAgain.
    - The service exports `day_values`, `cell_names`, `cells_by_name`, `group_cells`, `check_file`, and, added at integration, `kpi_catalogue`.
30. **Settings (part D):**
    - listKpis, the KPI settings and updateKpiSetting (P73), and listGroups.
    - The column map: read and saved with an ETag equal to the map version.
    - Source tests and their rejects.
    - Site-list imports. An import is scanned, refuses with 413 or 415, and never deletes.
    - Audit events: `kpi.updated`, `column_map.saved`, `source.tested`, `topology.imported` and `topology.failed`.
31. **Jobs and keys:**

    | Kind | Payload | Key |
    | --- | --- | --- |
    | `load` | `{file_id}` from intake's hand-over; `{file_id, load_id}` from a reload | reload: `load:<load_id>` |
    | `rollup` | | `rollup:<load>` |
    | `map_recompute` | `{slot, version}` | `map_recompute:<slot>:<version>` |
    | `source_test` | `{test_id}` | |
    | `topology_import` | `{import_id}` | |
    | `expected_report_check` | | |
    | `file_settle` | | |
    | `file_sweep` | | |

    - `map_recompute` runs only when a KPI's `agg` or `weight_slot` changes.
    - The load's settle transaction hands on `analyse:<load>`, `rollup:<load>`, `alert_check:<day>`, `notify:data_health_low:<day>` and `notify:parse_failed:<load>`. These follow 5.6's `notify` table.
    - `map_recompute` hands on `baseline:<slot>:<version>`.
    - Workers claim only registered kinds, so `analyse`, `baseline`, `alert_check` and `notify` jobs wait in the queue until 5.3 and 5.6 register them.
32. **Module boundary (recorded, not changed):**
    - By the database design, the load's own tables live in the `intake` schema: `intake.load`, `intake.reject`, `intake.source_health` and `intake.source_test`. Normalisation writes them.
    - Normalisation's load reads also join `intake.file`, `intake.source` and `intake.duplicate` directly.
    - This is a backlog item: intake should publish these reads.

## Seed (part E)

33. The seed (ADR 0032) gains the following for North:
    - E2's KPI catalogue, with aggregation and alarm levels from J8's fixture;
    - J8's groups, without members;
    - the upload source, and column map version 1;
    - F4's three files and two loads;
    - 30 loaded days of four files each, with their health rows.
    - Facts, sites and cells are not seeded (5.3).
    - Day columns move with the clock, by the whole days between the fixture clock and today.
    - `load_file` becomes `load`, and load jobs carry `{file_id, load_id}`.
34. **Named differences, each held by a test:**
    - listGroups: `cell_count` is 0, since no cells are seeded.
    - listLoadDays: `cells_reported` is 0, and `cells_expected` and `run` are null.
    - F4's list: steps and non-load labels still differ (B144).
    - The fixtures disagree on the KPI catalogue (B150).
35. The seed writes as the bootstrap admin with an explicit `workspace_id` on every row, as 4.5's seed does, so it does not go through `open_transaction`. Seeding `intake.source` writes one row-audit event per source.

## QA check and fixes

36. **Parsing outside any transaction (QA's blocking finding).**
    - The problem: the load and the source test parsed the file inside an open transaction, and `cs_app`'s idle-in-transaction limit is 10 s, so a long parse would have ended the connection.
    - The fix: `check_file` and `inspect_file` take the job's transaction opener. They parse with no transaction open, then use a short transaction for the cell and zone reads.
37. **Audit events last (B105).** In the KPI setting, the column map, the source test and the site-list import, the audit event now comes after the job enqueue, the response build and the job progress.
38. **Writes to `intake.source` go through intake:** `record_last_test` in intake's service (QA M1).
39. **A dead-lettered load is handed to analysis:** the file sweep enqueues `analyse:<load>` beside `notify:parse_failed:<load>`, as the load's own failure path does (QA M2).
40. **Known delays and limits:**
    - A stuck load settles about 36 minutes after its last attempt: core's retries at 1, 5 and 30 minutes, then the one-minute sweep.
    - The reader's value limit is high (B152).

## Consequences

- 5.3 builds on the exports listed in the refresh section of `briefs/5.3.md`.
- 5.3 adds the impact fields and the `baseline` handler.
- 5.6 registers `notify` and `alert_check`, which find their jobs already queued.
