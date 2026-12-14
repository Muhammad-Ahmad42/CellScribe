# ADR 0036 · Analysis (batch 5.3)

- **Status:** proposed. It was built on auto, at the user's instruction of 10 Dec 2026, so every choice below is the recommended option of `briefs/5.3.md` and its refresh after 5.2, and is recorded as proposed.
- **Date:** 11 Dec 2026.
- **Scope:**
  - runs, issues, episodes, fault signatures, causes and baselines;
  - the reads behind E1, E2, E5, E6, D4 and D7 (10b §2);
  - the work ran by ADR 0034: wiring, a migration gate, a contract gate, then parts B to F, then a QA check.
- **Packages:** none added. Hypothesis and sortedcontainers wait for the user's yes in 5.4.

## Decisions from the brief (all proposed)

1. **Baselines by weekday (N6, B13):** one baseline per cell and KPI, as the database design has it.
2. **Baseline window (D4-Q3):** 28 local days before the day (`baseline/window.py`). The days left out are:
   - outage days;
   - zone-change days;
   - missing values.
3. **Fewest days (I9):** 14 (`engine/constants.py`). Below that, the KPI's `alarm_at` is the only trigger, and the issue carries `not_enough_data`.
4. **Causes and signatures (N15, B14):** the fixtures' list. It is written as editable catalogue rows by `ensure_catalogue` (`catalogue/start_rows.py`), to be replaced when an RF engineer answers.
5. **The "Radio" family (O8-Q8):** the eight families only. Radio causes sit under interference or coverage.
6. **Thresholds and confidence (I9):** the fixtures' values, in `engine/constants.py`:
   - an issue is found at z 3, and its band is drawn at z 4 (MAD × 1.4826);
   - critical at z 6 and major at z 4;
   - confidence High at 75 % or more, Medium at 45 % or more, Low below;
   - the three best causes are kept.
7. **`retrain` and Naive Bayes:** rules only in 5.3. Batch 5.5 builds both, beside the labels.
8. **P193's `grain`:** flagged only; nothing changed.
9. **Composed reads:** they follow 07 §3 rule 3. `core/composed_parts.py` gives each part 2 s and answers `unavailable` with the `trace_id` when the part fails. Before 5.4, the note parts read as unavailable, never as zeros.
10. **Runs made up front:** the hand-over and `startRuns` create queued runs at once, each with its job.

Orchestrator decisions:

- **A.** Composed parts are as decision 9.
- **B.** Steps live in `analysis.run_step`. This touches ADR 0010 E5-Q1.
- **C.** The job is one kind, `analyse`, with two payloads: `{load_id}` for the hand-over and `{run_id}` for a run.
- **D.** A run is done after `find_causes`. The number check is added in 5.4.
- **E.** A failed load gives a failed run with `file_unreadable`.
- **F.** Labels are built in 5.5.
- **G.** `issue.created` is sent once per run and names the run.
- **H.** `startRuns` gives a `job` on each run item; the top-level `job` is the first run's.
- **I.** Episode names are the family and the site count. A one-cell episode is named by its KPI and start.
- **J.** A run for an uploaded file is started by hand, by the uploader.
- **K.** `p53_05` is 5.3's.
- **L.** A run that finishes behind a later-started whole-day run is superseded at once.

## Database (migration gate, `reviews/5.3/migrations.md`)

11. `p53_01` to `p53_06` chain on `p52_09`:
    - `p53_01`: run detail (`version`, `cell_count`, `job_id`), plus the new tables `run_load` and `run_step`;
    - `p53_02`: the issue's snapshot columns;
    - `p53_03`: `cause_type`;
    - `p53_04`: the group's detail;
    - `p53_05`: the KPI impact fields;
    - `p53_06`: the published view `analysis.load_run`, with `security_invoker = true`;
    - `p53_07`: the view gains the run's `finished_at` and its issue counts by severity, null until the run is done, so a load's `run` carries both.
12. The three new tables go through `secure_tenant_table`. No definer was added.

## Contract (contract gate)

13. All 16 items of brief §6 were taken as recommended. The new nullable fields are:
    - `IssueCell.site` and `Issue.coverage`;
    - `IssueRow.note`;
    - `IssuePage.day` and `IssuePage.run_id`.
14. `RunSummary.notes`, `RunSummary.figures` and `IssuePage.note_part` are composed parts.
15. `getCellSeries` answers 422 `CellSeriesRefused` with field codes.
16. `core/problems.FieldError` gained an optional `code`. It holds one of the contract's 12 `FieldErrorCode` values and is left out of the body when unset.

## Parts

17. **Wiring (orchestrator):**
    - the analysis router, which composes runs and results;
    - the kind lists in `job_kinds.py`;
    - `normalisation/analysis_types.py`, the types handed to analysis;
    - `core/workspace_basics.py`;
    - `issue.created` names `issue` or `run`.
18. **B, normalisation's share.** Each of these is published in normalisation's `service.py`:
    - baselines (`baseline/`, the `baseline` job, `baselines_for_day`);
    - the series read (`series/`, `getCellSeries`);
    - `fact_id` and `read_fact_id`;
    - `kpi_impacts`;
    - `fact_sources`.

    The load reads fill `run` from `analysis.load_run`; normalisation imports nothing from analysis.
19. **C, the engine and the job:**
    - `engine/`: compare, detect, severity, impact, lowest, groups, causes, rules (at most 8 conditions per rule);
    - `pipeline/`: the hand-over and the steps;
    - `store/`: writes, superseding and audit;
    - `catalogue/`;
    - a published `service.py`.

    `analyse` waits 30 s at a time, up to 600 s, while another load of the workspace is still checking. Intake publishes `other_loads_checking` for this.
20. **D, the runs API:**
    - the routes: listRuns, startRuns, getRun, cancelRun and retryRun;
    - getRun's ETag is the run's `version`;
    - a run whose job is dead reads `failed` with `attempts_exhausted`.

    The stale mark uses intake's published `freshness`, so J7 and E1 share one rule. Intake's stale hours come through `core.current_workspace_basics()`.

## Jobs

| Kind | Payload | Key | Enqueued by |
|---|---|---|---|
| `analyse` | `{load_id}` | `analyse:<load>` | normalisation's load, for a loaded or failed load; intake's file sweep, for a dead-lettered load |
| `analyse` | `{run_id}` | `analyse:<run>` | `startRuns`, and the hand-over for each run it creates; `retryRun` restarts the run's own dead job |
| `baseline` | `{slot}` | `baseline:<slot>:<version>` | `map_recompute` |
| `notify` | `{run_id}` | `notify:run:<run>` | `finish_run`, for a run that reaches `done`; it waits in the queue until 5.6 |

## Seed (B130's 5.3 part)

21. F4's "Analyse a day" job is `analyse`, at step `rank_impact`. Its step texts map to keys through an explicit table, and run jobs carry `{run_id}`.
22. Every seeded workspace gets the starting causes and signatures. They are read from `catalogue/start_rows.py` in Python, never copied into the JSON, and a second run adds nothing.
23. E1's runs whose day has a seeded load are seeded with their eight steps and links to that day's loads. So are F4's running run and the newer 16 Nov run that the replaced run points at. Issues, causes, episodes, cells and facts are not seeded, because no cells exist in the seed (B153).
24. **Named differences**, each held by `test_seed_runs.py`:
    - listRuns gives the runs on loaded days only, with issue counts of 0;
    - F4's run has no file;
    - the 15 Nov run's `partial` is null;
    - the 17 Nov run's summary is empty;
    - the mock answers 404 for F4's run, where the live API answers it as running.

## Consequences

- 5.4 adds the number check before a run is done, and fills the note parts.
- 5.5 builds labels, `retrain` and Naive Bayes over ai's published label view.
- 5.7 writes `cells_near` and `outage_status`, and uses the agent tools that analysis publishes.
- 5.8 calls `ensure_catalogue` when it creates a workspace.

# Batch 5.3: analysis decisions, the database, the contract, the parts and the jobs, all proposed.
