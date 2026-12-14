# E4 · Data health check

Step 1C · 19 Nov 2026. Sources in brackets use the tags of 06, line 5. **Inferred** and **proposed** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | E4 · Data health check |
| Route | `/w/[workspaceId]/analyses/loads/[loadId]`, route group `(app)`, inside the app frame (C1); rail area Analyses [06b · E4] |
| Release | MVP (no flag). The MVP loads daily facts only [02 · DM2]. The Cards board's "Alarm data" figure is V1, since alarms arrive in V1, and is hidden in the MVP; the `alarms` flag (V1, proposed in 06b) shows it (Q5) [02 · P25] |
| Label | confirmed [INV · E4]. The score's formula is open (Q1). The view across a period's files, the per-cell read and the threshold field are **inferred** (Q2) |
| Can see it | `loads.read`: Readers, that is workspace admin, manager, reviewer, engineer and viewer [07b · 4] |
| Can act on it | Leave cells out and Continue to analysis: `analyses.run` (engineer, workspace admin) [06b · E4]. Replace a file: `files.upload` (engineer, workspace admin) [06b · E4]. Open file formats and mapping: `sources.read`. Open the progress or the results: `analyses.read` |

## 2. Reference

Not designed. It follows "Result summary · E6 Analysis results": a header with breadcrumbs, a summary, then tables in frames [patterns · E6].

- The summary is the Cards board's "Data health" card: the HealthRing (72) beside a grid of three columns, gap 12 × 24, each a Mist 12/16 label over a 500 figure: "/0 values · 0.4% of cells", "Missing cell-days · 12", "Outages · 18.1% of cell-days", "Late files · 0", "Duplicates refused · 1" [board cards · Data health]. Its sixth cell, "Alarm data · Missing", holds "NIL values" in the MVP (Q5).
- The files and cells tables use E6's issues-table frame, toolbar and footer [board E6]; rejected rows use compact rows [board tables · Compact rows]; a missing value is a dash with its reason [board tables · Cell rules].
- Screenshots: `reference/screenshots/cards--midnight.png`, `cards--daylight.png`, `e6-analysis-results--midnight.png`, `tables--midnight.png`.

## 3. Purpose, entry points and exits

Show what the files for a load's days hold before the analysis, with the data-health score, "/0", NIL, outages, missing cell-days, and late or duplicate files, per file and per cell, so a person can continue, leave cells out or replace a file [INV · E4].

- **What the page covers.** `[loadId]` names one load, which is one parse of one file [DID · Table catalogue]. The page shows that load's days with every current file for them, so "per file" holds and the score is the one D1 and E6 show for the day's four files [board D1; board E6] (inferred; Q2). Any load of the day opens it: D1 names the day's newest current load, and each file row names its own (batch 5.2).
- **Entry points.** E3's "Check data health" [06b · E4]; D1's "Data health" link [board D1]; B5's "Check data health" step (`?from=setup`) [B5]; M10 for a parse failure or low data health [02 · N19; 06b · M10]; E5's list of files (inferred).
- **Exits.** "Continue to analysis" starts a run and opens E5, or returns to E2 when E4 was reached from it (`?from=new-analysis`); "Open analysis progress" (E5) and "Open results" (E6) when the days are analysed; "Start a new analysis" (E2); "Open file formats and mapping" (J8) [06b · J8]; "Back to setup" (B5) [B5 · Q6].

## 4. Layout

Inside C1. Page header with breadcrumbs, as E6: "Analyses" › "Data health · 17 Nov"; with `from=setup`, a small tertiary "Back to setup" takes the crumb row's place (B5 · Q6). Title "Data health check · 17 Nov", or "· 16 to 17 Nov" for a period; beside it a pill when the load is not loaded, or when the score is under the threshold. The Mist meta line: "4 files · 944 of 956 cells reported · data health 92 of 100" [PLAN · Reply format]. At the end, the one primary of section 7 [patterns · Page header].

Body, regions 20 apart:

1. **Banner slot**: the partial strip, a load still being checked, a file that could not be read, a replaced load, a score under the threshold (section 8).
2. **Summary card**, as the Cards board draws it: padding 16 × 20, gap 24, items centred; the HealthRing with the score; the grid of six figures.
3. **Files**, a table frame: the toolbar (title "Files", hint "Times in {zone} · UTC{offset}"); columns "File" (the name, 500; under it in Mist "Upload" or "Mailbox"), "Received" ("06:12", or "16 Nov · 23:40"), "Rows" (end-aligned, "12,082"; under it in Mist "0 rejected"), "/0", "NIL", "Data health" ("94 of 100"), "State" (pill), and an actions column with a visually hidden header holding a small tertiary "Replace".
4. **Rejected rows**, a compact table frame, only when a file has some: the toolbar (title "Rejected rows · {file}", hint "Rows that failed the checks. Fix them at the source, then replace the file."); columns "Row", "Column", "Reason"; the footer "Showing {shown} of {total}" with a small tertiary "Show more rows".
5. **Cells with findings**, a table frame: the toolbar (title, the hint, and the Input "Find a cell" with its search icon at the end); columns "Cell" (500), "Days reported" ("0 of 1"), "Missing days", "Outage days", "/0", "NIL" (figures end-aligned), and "In the analysis" (a native checkbox); the footer: at the start "{count} cells left out of the next analysis" with a small tertiary "Include them all", at the end "Show more cells".

## 5. Components

- Kit [components; 05 §10]: PageHeader (crumbs, a pill beside the title), Breadcrumbs, Card, HealthRing, Table (frame, sticky header, `num` cells, compact), Checkbox (native, P44), Input (leading icon), Pill (success, warning, critical, outline), Banner (warning, critical, info), Button (primary; tertiary sm), Tooltip, Toast, Skeleton, LoadingState, EmptyState, ErrorState, ResourceView, ActionButton [06 §8], VisuallyHidden. No new component.
- Code home: feature `analyses` [06 §2.2]: `components/data-health-page.tsx`, `components/data-health-summary.tsx`, `components/load-files-table.tsx`, `components/rejected-rows-table.tsx`, `components/load-cells-table.tsx`; `services/loads-service.ts` with `.mock.ts` and `.http.ts` (`get`, `cells`, `rejects`); `store/load-store.ts` keyed by load ID; `hooks/use-load.ts`; `lib/data-health-figures.ts` (labels and formats only). Replace uses E3's uploads store and files service, in the same feature. Copy in `analyses`.

## 6. Data

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Load | `Load` | — | the page | `GET /v1/workspaces/{ws}/loads/{loadId}`, "load status with rejected rows" [DID · Endpoints]; the shape is **inferred** | `features/analyses/mocks/loads.fixtures.ts` · `loadsFixtures.day17Nov` (load `019a8c3e…`, as B5's) |
| State | enum `checking`, `loaded`, `failed`, `superseded`; `superseded_by` | — | banners and the title's pill | `state`, `superseded_by` [DID · Time, loads and corrections] | `loadsFixtures.checking`, `.failed`, `.superseded` |
| Period | `{ first_day, last_day }`, dates in the workspace zone | days | "17 Nov" or "16 to 17 Nov" | `period` [DID · Table catalogue: period covered] | `loadsFixtures.day17Nov` |
| Score | integer 0 to 100, or null | points of 100 | the ring's "92"; the meta line "data health 92 of 100"; null: "—" with "Not scored: the file couldn't be read" | `score`, for the period's current files (**inferred**: `intake.load` holds one file's score; Q2). The formula is open (Q1) | `loadsFixtures.day17Nov` (92) |
| Threshold | integer or null | points of 100 | the pill "Below threshold" and its banner | `health_threshold` (**inferred**: M10 fires below it [INV · M10]) | `loadsFixtures.belowThreshold` (74 against 80) |
| Cells | integers `cells_expected` (null while the workspace has no cell list, batch 5.2) and `cells_reported` | cells | "944 of 956 cells reported" | `cells` (**inferred**) [PLAN · Reply format] | 956 and 944 |
| "/0" values | share of cells with any "/0" | % of cells | "0.4% of cells" | `figures.slash_zero_share`, computed by the API (**inferred**) [DID · Missing values and outages] | 0.004 |
| NIL values | share of cells with any NIL | % of cells | "0.2% of cells" | `figures.nil_share` (**inferred**) | 0.002 |
| Outages | share of cell-days in outage | % of cell-days | "18.1% of cell-days" | `figures.outage_share` (**inferred**) [DID · Missing values and outages] | 0.181 |
| Missing cell-days | integer | cell-days | "12" | `figures.missing_cell_days` (**inferred**) | 12 |
| Late files | integer | files | "0" | `figures.late_files` (**inferred**) [PLAN · Functionality map, Data health gate] | 0 |
| Duplicates refused | integer | files | "1" | `figures.duplicates_refused` (**inferred**) | 1 |
| Partial | `{ files_received, files_expected }` or null | files | the strip | `partial` [06 §6.4; ARCH · When things go wrong] | `loadsFixtures.partial` (3 of 4) |
| Files | array of `{ load_id, file_name, via, received_at, usual_at, expected_by, rows_read, rows_rejected, slash_zero, nil, score, state, replaced_at, replaced_by_name }`; `via` is `upload` or `mailbox`; `state` is `loaded`, `late`, `failed`, `duplicate`, `superseded` or `not_received` | rows, values | the Files table | `files[]` (**inferred**: the period's current loads, the refused duplicates, and expected files not received; Q3) | `loadsFixtures.day17Nov` (4 files, KPI_NR_17Nov.xlsx and kpi_daily_17nov.csv among them, the CSV being the file D4's board cites; the count stays 4 (1C, overlays); and KPI_NR_16Nov.xlsx refused) |
| Rejected rows | page of `{ row, column, reason }` | — | "418" · "DL throughput" · the reason's copy | `rejects` and `rejects_next_cursor` in the same answer [DID · Endpoints] | `loadsFixtures.failed` (214 rows, faker on a fixed seed) |
| Cells with findings | page of `{ cell_id, name, days_expected, days_reported, missing_days, outage_days, slash_zero, nil }` | days, values | the Cells table, sorted by the API: most missing days, then outage days | `GET /v1/workspaces/{ws}/loads/{loadId}/cells?q=&limit=25&cursor=` (**inferred**) | `load-cells.fixtures.ts` · `loadCellsFixtures.findings` (18 cells on a fixed seed, NR_0107_2 and NR_0233_1 among them), `loadCellsFixtures.none` |
| Run on these days | `{ id, state }` or null | — | picks the primary (section 7) | `run` (**inferred**) | `loadsFixtures.day17Nov` (done at 06:38), `loadsFixtures.notAnalysed` (none) |
| Cells left out | cell IDs | — | unticked rows; the footer's count | the page's `?exclude=` (inferred) | — |
| Time zone | IANA zone | — | the Files hint | `GET /v1/me` | `lib/session/mocks/me.fixtures.ts` · `meFixtures.engineerNoApprovals`; `meFixtures.twoWorkspaces` (South region as Viewer) |

- **Reject reasons.** A code from the API with copy in `analyses`; the list is fixed with the contract (Q6). **Proposed** codes: `unknown_cell` "The cell name is missing" (a row with no cell name) or "The cell is new and its technology isn't known" (a new cell when the column map has no vendor pack; a cell new to the workspace is otherwise created from the file, batch 5.2); `bad_date` "The date can't be read"; `outside_period` "The date is in the future or too old to keep" (a day after today in the workspace's zone, or before the oldest day kept); `repeated_row` "The same cell and day appear twice". "/0", NIL, blanks and text in a number column are not rejections: they are stored as missing [DID · Missing values and outages].
- **URL state** (nuqs; the navigation entry's `query`) [06 §3.2, §10]: `from` (`setup`, `new-analysis`), `exclude` (comma-separated cell IDs), `q` (the cell search).
- **Live updates.** While the load is `checking`, the store reads it again on each `job.progress` event that names the load or one of its files (inferred) [06 §6.5].

## 7. Actions

The header's primary depends on the days' run:

| Days' run | Primary |
| --- | --- |
| none, failed or cancelled; or `from=new-analysis` | "Continue to analysis" |
| running | "Open analysis progress" |
| done, no cell left out | "Open results" |
| done, cells left out | "Start a new analysis" |

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Continue to analysis | The primary | With `from=new-analysis`: E2 with `first_day`, `last_day` and `exclude`. Otherwise `POST /runs` with the period, all cells, `excluded_cell_ids` and all KPIs, with an `Idempotency-Key` [06 §6.4], then E5 | `analyses.run` | none | E5 opens with the run's steps | Disabled with its reason: "Data health appears when the check ends" (checking); "Fix or replace the file first" (failed); from `required_roles` without the capability. 5xx: critical banner "Couldn't start the analysis. Try again; it won't start twice." 429: toast |
| Open analysis progress, Open results | The primary | E5 or E6 for the days' run | `analyses.read` | none | The page opens | — |
| Start a new analysis | The primary | E2 with `first_day`, `last_day` and `exclude` | `analyses.run` | none | E2 opens | Disabled with its reason |
| Leave a cell out, or include it | The row's checkbox | Writes `exclude`; the footer's count follows. Nothing is saved on the load (inferred) | `analyses.run` | none | The status says "{cell} left out of the next analysis" or "{cell} back in the analysis" | — |
| Include them all | Small tertiary in the Cells footer | Clears `exclude` | `analyses.run` | none | The status says "Every cell is back in the analysis" | — |
| Find a cell | "Find a cell" | Writes `q`; the cells are read again | `loads.read` | none | The matching cells show | The Cells frame shows its error |
| Replace a file | Small tertiary "Replace" on a current file's row | Opens the file chooser for one CSV or XLSX file, checked as on E3; then O13; on confirm, `POST /files` with `replaces_load_id` and an `Idempotency-Key`; O11 opens and follows it | `files.upload` | O13, short form (section 9) | Toast "Replacement started · {file}"; once loaded, the page reads the new load and the old row shows "Replaced". Toast "{file} replaced · Data health {score} of 100" | A file that fails the browser's checks: alert toast "Use a CSV or XLSX file." or "Larger than the 50 MB limit." Upload failures as on E3, in O11, and an alert toast "Couldn't replace {file}" |
| Open file formats and mapping | Small tertiary in the failed banner | Opens J8 | `sources.read` | none | J8 opens | Disabled with its reason |
| Open the current data health | Small tertiary in the replaced banner | E4 for `superseded_by` | `loads.read` | none | The page opens | — |
| Show more rows, Show more cells | Small tertiary in a footer | Loads the next page | `loads.read` | none | Rows join at the foot | Alert toast "Couldn't load more" with "Retry" |
| Back to setup | Small tertiary in the crumb row | Opens B5 | — | none | B5 opens | — |
| Retry | "Retry" in an error state | Reads the load, or the part that failed, again | `loads.read` | none | The part shows | The error stays, with its reference |

## 8. States

| State | When | Exact copy | Scenario |
| --- | --- | --- | --- |
| Default | the load is loaded | Title "Data health check · {period}". The meta line of section 4. Figures "/0 values", "Missing cell-days", "Outages", "Late files", "Duplicates refused", "NIL values". Files: "Files", hint "Times in {zone} · UTC{offset}", headers "File" · "Received" · "Rows" · "/0" · "NIL" · "Data health" · "State". Cells: "Cells with findings", hint "Untick a cell to leave it out of the next analysis.", search "Find a cell", headers "Cell" · "Days reported" · "Missing days" · "Outage days" · "/0" · "NIL" · "In the analysis" | default |
| File pills | per file | Loaded: success pill, check, "Loaded". Late: warning pill, clock, "Late", tooltip "Arrived {time}; usual time {time}". Failed: critical pill, cross, "Failed". Duplicate: warning pill, triangle, "Duplicate", line "Already loaded on {date} at {time}, so it was refused" [board inputs]. Replaced: outline pill "Replaced", line "Replaced at {time} by {file}". Not received: warning pill, triangle, "Not received", line "Expected by {time}" | default; `loadsFixtures.partial` |
| Partial data | fewer files than expected | Warning banner: "**{received} of {expected} files loaded.** The ranking may change when the last file arrives." [DID · States] | partial |
| Below threshold | the score is under the threshold | Warning pill "Below threshold" beside the title; warning banner: "**Data health is below the workspace threshold.** {score} of 100, against a threshold of {threshold}. Check the files before you continue." | `loadsFixtures.belowThreshold` |
| Checking | the load is not finished | Info banner: "**Checking the files.** Data health appears when the check ends." The ring and figures in skeleton; each file's State reads its step, as on E3 | `loadsFixtures.checking` |
| Failed | a file would not parse | Critical banner: "**{file} couldn't be read.** {count} rows were rejected, so no analysis runs on this file. Fix the rows or the column mapping, then replace the file." with "Open file formats and mapping"; the score "—" with its reason; the rejected rows show [ARCH · When things go wrong] | `loadsFixtures.failed` |
| Replaced | `superseded` | Info banner: "**A corrected file replaced this one.** {file} arrived on {date} at {time}." with "Open the current data health" [DID · Time, loads and corrections] | `loadsFixtures.superseded` |
| Dashes | a figure is missing | "—" with its reason in the tooltip and the accessible name, such as "Not scored: the file couldn't be read" [05 §4.3] | `loadsFixtures.failed` |
| Loading | first read | The header's lines, the summary (a 72 ring, six figure blocks) and both tables' rows in skeleton; `aria-busy="true"` | slow |
| Empty, cells | no cell has a finding | In the Cells frame: "No cell has a finding" · "All {expected} cells reported every day, with no outage, "/0" or NIL." | `loadCellsFixtures.none` |
| Empty, search | nothing matches `q` | "No cell matches "{q}"" · "Check the name, or clear the search." · small secondary "Clear the search" | default, with a search |
| Error | the load fails | In place of the summary: critical icon, "Couldn't load the data health" · the shared cause line and "Nothing was lost." (06 §9) · "Reference {traceId}" · small secondary "Retry" | error |
| Error, one part | the cells read fails alone | In the Cells frame: "Couldn't load the cells" · the cause line and "Nothing was lost." · "Retry"; the rest works | error for one feature |
| Rate limited | 429 | Alert toast: "Too many requests. Try again in {seconds} seconds." | error, with `problemFixtures.rateLimited` |
| No permission | no `loads.read`, or 403 | A8 in place. Without `analyses.run`, the checkboxes and the primary are disabled with the reason from `required_roles`; without `files.upload`, "Replace" is | no permission; `meFixtures.twoWorkspaces` |
| Not found | 404 | A9 in place [06 §3.3] | — |

Not enough data, Waiting for approval, Offline and Validation do not apply. Stale does not apply either: an older load is history, and the stale banner belongs to the lists (E1).

## 9. Overlays and emails

- **O13 Confirm destructive action**, for Replace, in its short form with no name to type: the old file and its load stay in the history, as replaced, so nothing is deleted [DID · Lineage]. Passed: the title "Replace {file}?"; the body "The new file replaces its rows for {period}. The days are analysed again, and reports already sent are marked "data changed after sending"."; the buttons "Keep the current file" and "Replace the file" [ARCH · When things go wrong]. On confirm the page starts the upload; on cancel focus returns to the row's "Replace". O13's openers in the inventory (J3, I2, J16, J15; F7 in 06b) gain E4 (Q4).
- **O11** follows the replacement's upload [INV · O11]. **O14** at the root.
- No email from E4. M10 links here for a parse failure or low data health [02 · N19; 06b · M10]. A replacement flags the sent reports it changes, shown on G2 (its spec).

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The columns that hold lists, tables, charts and grids take the room; side columns, forms, menus and dialogs keep their desktop width |
| Desktop, 1280 and up | Section 4; the Files table fits the 1124 inner width |
| Laptop, 1024 to 1279 | The icon rail; padding 24; the grid keeps three columns; the tables keep E6's minimum width and scroll sideways in their frames, headers sticky [02 · DS4] |
| Tablet, 768 to 1023 | The menu sheet; as laptop; hit areas 44 on coarse pointers [02 · DS5] |
| Phone, under 768 | The bottom bar; padding 16. The primary sits under the meta line at full width. The ring sits above the grid, which takes two columns. Files become cards, as the Tables board draws them: the name with its pill; "Upload · 06:12"; "12,082 rows · 0 rejected · data health 94 of 100"; "Replace" at full width. Cells become cards: the name with its "In the analysis" checkbox at the end; "0 of 1 days · 1 missing · 0 in outage · "/0" 0 · NIL 0". Rejected rows become cards: "Row 418 · {column}" over the reason |

## 11. Motion

| What | Motion | Reduced motion |
| --- | --- | --- |
| HealthRing | Its arc draws once on first render, as a chart's line reveal at `--dur-panel` [05 §8] | Drawn at its value |
| Banners, rows, pills | Appear and change without motion; no stagger [02 · P42] | The same |
| Checkbox | Its state changes at once | The same |
| O13 | The dialog preset: scale 0.98 to 1 with a fade at `--dur-panel` | Fade |
| Toasts | Slide in and out at `--dur-panel` | Fade |
| Skeleton | The export's pulse | Still |

Page change: the template's preset; reduced motion: the fade alone.

## 12. Accessibility

- `h1` "Data health check · {period}". The ring is `role="img"` named "Data health score 92 out of 100" [board cards]; the figures are a `dl`, each label a `dt` and figure a `dd`.
- Each table has a visually hidden caption; the actions column has a visually hidden header "Actions". Each checkbox is named "Include {cell} in the analysis"; a disabled one stays focusable and gives its reason through its tooltip and `aria-describedby` [06 §8].
- Live region: one polite `role="status"`: "Data health ready: {score} of 100." when the check ends; the leave-out and include lines of section 7; "{file} replaced." The failed banner uses `role="alert"`, once.
- Keyboard order: the crumb row, the primary, the banner's actions, each file's "Replace", the rejected rows' "Show more rows", "Find a cell", each checkbox, "Include them all", "Show more cells". `--focus-ring` on each.
- AA in Midnight and Daylight; status by icon and word; frames turn solid under reduced transparency or solid surfaces (P43).

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | The summary shows the score and the six figures with their units; a missing figure is a dash with its reason, never 0 | "E4 shows the score and the six data-health figures" |
| 2 | The Files table lists the period's files with times in the workspace zone, rows, "/0", NIL, score and state; late, duplicate, replaced and missing files show their pill and line | "E4 lists each file with its own checks" |
| 3 | Fewer files than expected shows the partial strip | "E4 shows the partial data strip" |
| 4 | A file that would not parse shows the critical banner and the rejected rows with their row numbers, and Continue is disabled with its reason | "E4 shows rejected rows and blocks a file that couldn't be read" |
| 5 | Unticking cells writes `exclude`; Continue sends them as `excluded_cell_ids` | "E4 leaves cells out of the next analysis" |
| 6 | Continue starts a run and opens E5; with `from=new-analysis` it opens E2 with the days and the cells left out | Playwright: "E4 continues to analysis" |
| 7 | For analysed days the primary reads "Open results"; with a cell left out, "Start a new analysis" opens E2 | "E4 offers the results of analysed days" |
| 8 | Replace opens O13's short form, then uploads with `replaces_load_id` and opens O11 | Playwright: "E4 replaces a file after confirming" |
| 9 | A score under the threshold shows the pill and the banner | "E4 marks data health below the threshold" |
| 10 | A viewer sees the page read-only, each action disabled with its reason; without `loads.read`, A8 | "E4 explains the actions a role cannot take" and Playwright: "E4 shows Access denied without loads.read" |
| 11 | With `from=setup`, "Back to setup" opens B5 | "E4 shows Back to setup when opened from the checklist" |
| 12 | No serious or critical axe violation in both themes at 1440 and 390 | Playwright: "E4 passes accessibility checks in both themes" |
| 13 | 1920, 1440, 1280, 1024, 768 and 390 behave as section 10 | Playwright: "E4 at the test widths" |

**Settled by ADR 0010 (20 Nov 2026):**

- **Q2 · ADR 0010 (E4-Q2):** (a); a stored health row per workspace, source and day, recomputed when a load finishes; a run records the score it used.
- **Q3 · ADR 0010 (E4-Q3):** split: each source says whether a file is expected daily; the schedule (J12) names the sources it waits for and the wait. A file is late 30 minutes past its usual arrival; a schedule waits 90 minutes by default (0 to 360).

**For a later step:**

- **Q1 · The score's formula.** No source defines it [01 · 3.2; PLAN · Functionality map]. The formula is settled with a senior RF engineer (backlog B14), together with the KPI dictionary, for example as the share of expected cell-days that arrived complete and usable, on 0 to 100. Fixtures use 92 until then.
- **Q6 · Contract, step 2.5:** the reject reason codes and their copy; the cells endpoint and its sort; the figures as shares computed by the API.

**Settled in the group review (main thread, 20 Nov 2026):**

- **Q4 · Replace.** Replace confirms with O13's short form; 06b's O13 row lists it.
- **Q5 · "Alarm data · Missing" on the Cards board.** "Alarm data" is hidden in the MVP and shown with the `alarms` flag (V1, proposed in 06b).

**Built in batch 3.3** (26 Nov 2026):

- Reads `getLoad`, `listLoadCells` and `listLoadRejects`; "Continue" starts the day's run with the cells left out and opens E5.
- "Replace" asks O13, then hands the file to the uploads store, so O11 shows it.
- Rejected rows follow the first file that has some (P202).
