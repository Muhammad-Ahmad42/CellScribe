# Batch 5.2 report · normalisation: the load job, column maps, data health, the KPI catalogue, source tests and the site list · 11 Dec 2026

**Built and checked.** Nothing is committed. Following your instruction of 11 Dec 2026, batch 5.3 starts now, and the next stop for "go" is the end of Phase 5. Every decision below is built as recommended and can still be changed.

## 1. What was done

- **Wiring (orchestrator):**
  - `core/zones.py`, the zone in force on each day, shared with later batches;
  - `modules/normalisation/staging.py`, the types shared between the parts;
  - the routers and the job kind lists;
  - the schedule test now compares the schedule with every registered platform kind.
- **Migration gate (`p52_01` to `p52_08`):**
  - the load's new columns and the reason for each missing value;
  - `kpi.load_row` lineage;
  - source tests, site-list imports and duplicate records;
  - four purges and two sweep functions.
- **Contract gate:** twelve items, none breaking, including:
  - the reload's 409;
  - 422s with a pointer for the column map and the KPI setting;
  - `not_a_number`, and a nullable expected cell count.
- **Part A, intake side:**
  - the load hand-over (`begin_load`, `settle_file` with one `FileOutcome`, `must_wait`);
  - the late-report and stalled-file sweeps;
  - the duplicate record;
  - sources' last test and stale mark.
- **Part B, reading and maps:**
  - the CSV reader with its limits;
  - the provisional `huawei_nr_daily` vendor pack;
  - J8's map rules;
  - the map repository, with first maps from a pack and slots that are never reused.
- **Part C, load, health and reads:**
  - the `load` job: parse outside any transaction, then one all-or-nothing write under the workspace's lock;
  - superseding, data health per source and day, and the hand-overs;
  - `rollup` and `map_recompute`;
  - six load routes, including loadFileAgain.
- **Part D, settings:**
  - listKpis, the KPI settings and updateKpiSetting, and listGroups;
  - the column map read and save;
  - source tests and their rejects;
  - site-list imports, which are scanned and never delete.
- **Part E, seed:**
  - North's KPI catalogue, groups, upload source and column map;
  - F4's three files and two loads;
  - 30 loaded days with their health rows;
  - `load_file` renamed `load`.
- **Integration (orchestrator):**
  - Jobs couldn't see their own workspace's time zone or health threshold. `p52_09` adds `core.current_workspace_basics()`, and `core/workspace_basics.py` reads it.
  - An intake flow test failed only in sequence, because `load` is now a claimable kind.
  - Smaller fixes:
    - a function over 40 lines;
    - the cell count for J8;
    - recording the job on a reload;
    - the `kpi_catalogue` export.
- **QA check:** pass, after one blocking fix. Files were parsed inside an open transaction, and the 10 s idle limit would have ended any long parse. Four audit-order fixes, and 41 new tests. I then fixed both of QA's open minor findings:
  - normalisation no longer writes intake's `last_test` column;
  - a dead-lettered load is now handed to analysis.
- **Ahead for 5.3:**
  - the 5.3 brief is refreshed with what 5.2 actually exports;
  - the 5.3 contract gate (run 0) is done: 16 items, 209 contract tests;
  - `issue.created` may now name a run.

## 2. Evidence

- **`apps/api`:**
  - ruff and format are clean (636 files), and strict mypy is clean (635 files).
  - **663 unit tests pass, with 1 expected failure (B133).**
  - **774 database tests pass, 0 fail, 1 skipped (the opt-in load test).** Every migration applies and rolls back.
- **Load test** (decision 12, on demand):
  - a 5,000-cell day loads in 0.59 s;
  - 30 hourly days at 5,000 cells (3.6 million rows) load in 39.7 s in part C's run and 91.8 s in QA's, both under the 120 s limit.
- **Other packages:**
  - `packages/contracts`: 209 tests;
  - `apps/web`: typecheck and lint are clean, the 5.3 gate's run has 3,334 tests, and `seed:check` and the 5 seed tests pass.
- **Rule checks:** 8,776 files, 0 problems.
- **Not run:**
  - browser tests, by your instruction of 7 Dec 2026, and no live stack;
  - XLSX reading, which waits for the packages.
- **Records:**
  - ADR 0035;
  - `reviews/5.2/migrations.md` and `qa.md`;
  - the backlog: B16 done, B121 and B130 done for 5.2, B141 partly done, B144 to B152 new;
  - `apps/api/CLAUDE.md`;
  - the board.

## 3. Decisions (built as recommended; say if you want one changed)

| # | Decision | Built |
| --- | --- | --- |
| 1 | Health formula and outage rule (B14) | The provisional formula, with its parts stored so it can change without a migration |
| 2 | Cells missing from the site list | Created on first sight, with the RAT from the vendor pack; `unknown_cell` stays for a row with no name, or a new cell with no pack |
| 3 | Rejected rows | All or nothing |
| 4 | Superseding | The newest load wins for each cell, day and slot; a load is marked superseded only when fully covered |
| 5 | Where test results live | `intake.source_test` and its rejects, 30 days, with a copy in the source's `last_test` |
| 6 | XLSX reader | **Waits for your yes** on openpyxl 3.1.5, et-xmlfile 2.0.0, defusedxml 0.7.1 and types-openpyxl |
| 7 | `partial` on a source's last file | Loaded with some columns not mapped |
| 8 | Late reports and stalled files | One platform sweep a minute |
| 9 | Retention | Duplicates 90 days, tests 30 days, site-list rejects 90 days, `kpi.load_row` as long as its facts |
| 10 | Load lists | Both `/loads` and `/load-days` stay (P191) |
| 11 | Day score | Combined at read time |
| 12 | Load test | Run now, on demand |
| 13 | Write time | The 120 s limit stays |
| 14 | Type refusals | `type_not_allowed` and `archive_limits` |
| 15 | Impact fields on `kpi.definition` | 5.3 adds them |
| Integration | A definer for jobs to read the workspace's zone, threshold and stale hours (`p52_09`) | Built; `cs_app` only, current workspace only |

## 4. Problems found in the sources or the reference

- **The web fixtures disagree on the KPI catalogue (B150).**
  - E2's catalogue has seven KPIs (`availability`, `ho_sr`, `sgnb_add_sr`).
  - J6, J8 and the vendor pack have six (`cell_availability`, `sgnb_addition_sr`).
  - The seed follows E2.
- **E4's sample files say they came by mailbox,** while F4's are uploads. The seed puts them all on the upload source.
- **F4's step texts differ from E3's (B144):**
  - "Read the files" has no load step;
  - "Check data health" is "Scoring data health".
- **The 5.3 contract gate found the "radio" cause family in two web fixtures and three designed screens (B151).** It is not one of the eight families, so it waits on 5.3's decision 5.

## 5. Next step

**Batch 5.3, analysis**, starting now from `briefs/5.3.md`, with its refresh and contract-gate sections:

1. Wiring: `core/workspace_basics.py` is already in place. The wiring adds the routers and the `analyse` and `baseline` kinds.
2. The migration gate: `p53_01` to `p53_05`, built on `p52_09`.
3. Parts:
   - B, baselines and series;
   - C, the engine, jobs and catalogue;
   - E, the results API;
   - D, the runs API, after C;
   - F, the seed.
4. A QA check, with the 2 s test on generated data.

About a day.

## 6. Files created or changed

- **`apps/api/src/cellscribe/`:**
  - `modules/normalisation/`: 69 files, new;
  - `modules/intake/`:
    - `loads.py`, `load_repository.py`, `load_reads.py`, `sweeps.py` and `duplicates.py`;
    - `sources/` (`last_test`, `partial`, the stale mark, `record_last_test`);
    - `upload/service.py` (the duplicate record, `_usable_name`);
    - `jobs.py`, `schemas.py`, `texts.py` and `service.py`;
  - `core/zones.py` and `core/workspace_basics.py`, new;
  - `core/events/registry.py` (`run` on `issue.created`, for 5.3);
  - `job_kinds.py`, `main.py`, and the shared job lists (`schedule.py`, `upkeep_kinds.py`, `catalogue.py`);
  - `migrations/versions/p52_01` to `p52_09`;
  - `seed/load_records.py` and `load_rows.py` (new), with `records.py`, `writer.py` and `clock.py`;
  - tests: unit and database tests for every part, `test_qa52_*`, `test_zones.py` and `test_workspace_basics.py`, plus edits to `test_job_rules.py`, `test_isolation.py`, `samples.py`, `intake_flow_tools.py` and the seed tests.
- **`packages/contracts/`:**
  - the 5.2 gate: OpenAPI files, the normalisation contract test and the generated types;
  - the 5.3 gate: the analysis and worklist schemas, paths, examples, tests and the generated types.
- **`apps/web/`:**
  - the 5.2 gate's mocks and libs (`load-health-view.ts`, `upload-file-view.ts`, `data-sources-test-walk.ts`, fixtures);
  - the 5.3 gate's worklist and analyses schemas, components, mocks and messages;
  - the seed files in `src/dev/seed/`.
- **`infra/seed/cellscribe-seed.json`:** re-exported by `seed:export`.
- **`docs/implementation/`:**
  - ADR 0035;
  - `reviews/5.2/` (`migrations.md`, `qa.md`, this report);
  - `briefs/5.2.md`, `5.3.md` and `5.4.md`;
  - `phase-5-board.md`, `backlog.md` and `PROGRESS.md`;
  - the screen specs E1, E2, E3, E4, E5, E6, D4, D7, J7, J8 and M10.
- **`apps/api/CLAUDE.md`:** the normalisation entry.

## Models used

| Work | Model | Reviewed by |
| --- | --- | --- |
| Orchestration, wiring, integration fixes, records, this report | Opus 5.5 (main thread) | Checks rerun |
| Migrations `p52_01` to `p52_09` and the migration gate | Sonnet 5.5 (`database-specialist`) | Main thread reran the database tests |
| Contract gates (5.2 and 5.3's run 0) and web mocks | Sonnet 5.5 (`api-contract-keeper`) | Contract and web tests, rerun by the main thread |
| Parts A to E | Sonnet 5.5 (`backend-builder`) | The QA check |
| QA check | Sonnet 5.5 (`qa-engineer`) | Main thread |

No Fable (ADR 0034). No security review: ADR 0034 gives 5.2 the QA check only.

## Tool directives used

None added by 5.2. The seven in the repository predate it:
- `macros.py:33`, `test_security51_edge_planted_results.py:23`, `test_quarantine_qa_units.py:57` and `test_sources_qa_rules.py:28` are from 5.1;
- `test_processes.py:38` is from 4.4;
- `lint-rules.test.ts:1` and `10-keycloak.sh:1` are older still.

Parts A and E each added one directive during the work, and both were removed with clean fixes: `settle_file`'s `PLR0913` and a `type: ignore` in the seed tests.
