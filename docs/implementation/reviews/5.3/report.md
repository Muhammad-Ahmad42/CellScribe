# Batch 5.3 report · analysis

Built on auto on 11 to 14 Dec 2026, by ADR 0034. The decisions are recorded in ADR 0036; each is the brief's recommended option, listed as proposed.

## 1. What was done

- **Migrations `p53_01` to `p53_07`:**
  - run detail;
  - `run_load` and `run_step`;
  - the issue's snapshot columns;
  - `cause_type`;
  - the group detail;
  - the KPI impact fields;
  - the published view `analysis.load_run`, later widened with the finish time and issue counts.
- **Normalisation's share:**
  - baselines (28 days, the `baseline` job);
  - `getCellSeries`;
  - fact IDs, fact sources and KPI impacts;
  - the load reads' `run`.
- **The engine and the `analyse` job:**
  - the hand-over and queued runs;
  - compare, detect, severity, impact, groups, signatures and causes;
  - superseding;
  - `notify` on finish;
  - the starting catalogue.
- **The runs API:** listRuns, startRuns, getRun, cancelRun and retryRun.
- **The results API:** listIssues, getIssue, listEpisodes, listFaultSignatures, listSignatureIssues and listCauses, plus the agent tools.
- **`core/composed_parts.py`** gives each composed part 2 s, then `unavailable` with the `trace_id`.
- **`FieldError.code`** carries the contract's codes.
- **The seed:** analysis jobs, the starting catalogue for every workspace, and 28 runs with their steps and loads.
- **The QA check:** 20 tests, including a test that `GET /issues` answers within 2 s on generated data. It found three defects, all fixed (`reviews/5.3/qa.md`).

## 2. Evidence

- `apps/api`:
  - ruff is clean, and format reports 782 files formatted;
  - mypy is clean on 781 files;
  - **715 unit tests** pass, plus 1 expected failure (B133);
  - **911 database tests** pass, with 1 skipped.
- Web typecheck and lint are clean; `seed:check` passes 2; the contract tests pass 209.
- Rule checks `--all --directives`: 8,929 files and 0 problems. No new directive.
- The migration gate is in `reviews/5.3/migrations.md`, and the QA check is in `reviews/5.3/qa.md`.

## 3. Decisions for the user

All are built as recommended and listed as proposed in ADR 0036 · 1 to 10:
- one baseline per cell and KPI (N6);
- a 28-day window, with at least 14 days;
- the fixtures' causes and signatures (N15);
- eight cause families;
- the fixtures' thresholds;
- rules only until 5.5;
- runs made up front.

## 4. Problems found in the sources

- The web fixtures disagree on cause families and the KPI catalogue (B150, B151).
- The starting rules name KPI codes that the seed lacks (B155).

## 5. Next

Batch 5.4 (AI notes on Gemini), with 5.5 to 5.8 and Phase 6 brought forward in parallel, at the user's instruction of 14 Dec 2026.

## 6. Files

- **Analysis:** `apps/api/src/cellscribe/modules/analysis/**`.
- **Normalisation:**
  - `baseline/` and `series/`;
  - `fact_ids.py`, `fact_sources.py`, `kpi_impacts.py`, `load_runs.py`, `analysis_types.py`;
  - edits to `catalogue.py`, `catalogue_repository.py`, `reads.py`, `day_reads.py`, `router.py` and `service.py`.
- **Intake:** `load_repository.py`, `loads.py`, `service.py` and `sources/repository.py`.
- **Core:**
  - `composed_parts.py`, `problems.py` and `events/registry.py`;
  - `job_kinds.py` and `main.py`.
- **Migrations:** `p53_01` to `p53_07`.
- **Tests:** in `tests/` and `tests/integration/`.
- **Seed:** `seed/analysis_*.py` and `apps/web/src/dev/seed/seed-analysis*.ts`, plus the re-exported `infra/seed/cellscribe-seed.json`.
- **Contract:** `packages/contracts/**` and the web mocks.
- **Records:**
  - ADR 0036;
  - the brief, the board, the backlog and `PROGRESS.md`;
  - `apps/api/CLAUDE.md`.

# Batch 5.3 report: what was built, the evidence, the proposed decisions and what comes next.
