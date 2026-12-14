# Batch 5.3 QA check

**Verdict: pass, after three fixes by the orchestrator.**

The QA engineer wrote the tests listed below, then stopped before writing this report when the session ended. The orchestrator ran those tests, fixed the three defects they found, and wrote this summary on 14 Dec 2026.

## Tests added by QA

- `tests/integration/issue_volume.py` builds a realistic generated day for `test_issue_speed.py`: thousands of cells, about 10 KPIs, one whole-day run, two scoped runs, groups and episodes. The speed test has 6 tests:
  - `GET /issues` in the day view and the run view, on the first page and a cursor page, each answers under 2 s;
  - `one_per_episode` answers under 2 s;
  - a page over 200 is refused.
- `test_qa53_defects.py`, 8 tests:
  - a bad or undecodable cursor answers 422;
  - huge cursor values answer 422 or 200, never 500;
  - an issue of a retired KPI is still listed and readable.
- `test_qa53_audit_order.py`, 3 tests: the hand-over, the run, start, cancel, retry and stopping each write their audit event last (B105).
- `test_qa53_rerun.py`, 3 tests:
  - re-running an old day leaves today's baseline unchanged;
  - an old day's issues use that day's own normal;
  - a superseded run refuses cancel and retry with 409.

## Defects and fixes

| # | Severity | Defect | Fix |
|---|---|---|---|
| 1 | blocking | An issue of a retired KPI raised a `KeyError` (500) in listIssues and getIssue. The results read the catalogue without retired KPIs | `kpi_catalogue(session, with_retired=True)` in normalisation's service; the results lookups use it |
| 2 | blocking | A cursor that carried a value above the integer range raised a `DataError` (500) in listEpisodes | `results/cursors.whole` refuses values above 2³¹ − 1 with 422 |
| 3 | minor (B105) | Stopping a running run wrote its audit event before the job read and the state change | `pipeline/cancel.py` writes `run.cancel_requested` last |
| 4 | minor | getIssue's evidence lines and cause line assumed a shape the engine never writes (found at integration) | `results/evidence.condition_items`, `texts.condition_line` and `texts.cause_line`; 4 unit tests |
| 5 | minor | The day view's cover rule ignored excluded cells and KPI-only scopes (found at integration) | `results/issue_repository.py` now matches the engine's `covers` |
| 6 | minor | `test_p53_schema.py` read the first run in a shared database, so it failed in the full suite | scoped to its own run and issues |

## Review points (brief §8)

- **A missing value is never 0:** pass. Impact counts carry their reasons, and D7's counts are `not_counted` before any run. Before 5.4 the composed parts read as unavailable.
- **One current whole-day run, and scoped runs beside it:** pass (`test_results_issues.py`, defect 5).
- **A retried old run never supersedes a newer one, and superseded runs are read-only:** pass (`test_qa53_rerun.py`, and the runs tests).
- **Re-running an old day leaves today's baseline unchanged:** pass (`test_qa53_rerun.py`).
- **404 for a non-member, 403 with `required_roles`:** pass (results and runs tests).
- **`GET /issues` under 2 s with pages of at most 200:** pass (`test_issue_speed.py`). B16 stays open: the generator covers one day, not 30 days at 5,000 cells.
- **Steps move only through jobs; cancel leaves later steps `not_run`; a dead job reads `failed`:** pass (runs tests).
- **A failed load gives a failed run with `file_unreadable`, and its retry is refused:** pass (pipeline tests).
- **Audit events late (B105):** pass after defect 3.
- **Module boundaries:** pass. Analysis imports normalisation and intake only through their `service.py`, and normalisation reads only analysis's published view.
- **Seed:** pass (`test_seed_runs.py`).
- **Isolation and the route walk:** pass (`test_isolation.py`, the start-up walk).

## Still open

- The end-to-end test, from a loaded day through the real `analyse` job to getIssue's evidence lines and their sources, was not written. The two halves are joined by unit tests only (B159).
- B16, the load test at 5,000 cells.

# Batch 5.3 QA check: the tests QA added, the defects found and fixed, and each review point.
