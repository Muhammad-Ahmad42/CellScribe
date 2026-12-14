# E1 · Analyses

Step 1C · 19 Nov 2026. Sources in brackets use the tags of 06, line 5. **Inferred** and **proposed** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | E1 · Analyses |
| Route | `/w/[workspaceId]/analyses`, route group `(app)`, inside the app frame (C1); rail area Analyses [06b · E1; 06b · Rail areas] |
| Release | MVP (no flag). Runs of kind `verification` belong to change verification, V1 behind `changes`, and are not listed while that flag is off (inferred) [04b · Values inside MVP tables; 06b · Flags] |
| Label | inferred [INV · E1]. The list endpoint, the run's trigger, its scope and its counts are **inferred**: no source lists runs [04 · 9.3] |
| Can see it | `analyses.read`: Readers, that is workspace admin, manager, reviewer, engineer and viewer [07b · 4]. A field engineer or a care agent gets A8 |
| Can act on it | Open a run and use the filters: `analyses.read`. Start analysis: `analyses.run`, held by engineer and workspace admin [07b · 4]. The web never compares roles [0009 · C13] |

## 2. Reference

Not designed. It follows "List and queue · E7 Approvals" [patterns · E7] in the table form of E7's other tabs, with the toolbar and footer of E6's issues table [patterns · E6]:

- Boards: `reference/extracted/boards/e7-approvals--decided-today.html` (plain header, a table in a frame); `e6-analysis-results.html` (toolbar with a title, a hint and a SegmentedControl; footer "Showing 8 of 31" with a small tertiary button); `inputs.html` · Filters (the Day control: previous, the day, next; filter chips); `tables.html` · On a phone (rows as cards) and Cell rules (a missing value is a dash with its reason).
- Screenshots: `reference/screenshots/e7-approvals--midnight--decided-today.png` and `e7-approvals--daylight--decided-today.png`; `e6-analysis-results--midnight.png`; `inputs--midnight.png`; `tables--midnight.png`.
- A run is named as E6's breadcrumb names it: "Daily load · 17 Nov" [board E6].

## 3. Purpose, entry points and exits

List every analysis run, whether scheduled, from an email or started by hand, with its files, data-health score, issues found and state, so a person can open one or start one [INV · E1].

- **Entry points.** The rail's Analyses item [06b · E1]; the "Analyses" breadcrumb on E2 to E6 [board E6]; E2 after a start that made several runs (E2, Q1); the address typed.
- **Exits.** A run's label opens E5 while it runs and after it failed or was cancelled, and E6 once it is done or replaced (inferred: E6 shows results only once they exist) [06b · E5, E6]. "Start analysis" opens E2 [06b · E2].

## 4. Layout

Inside C1. Main as the shell gives it: at most 1180 wide, padding 24 × 28 × 40, regions 20 apart. The page header is the plain form, as on E7: E1 is the first page of its area, so it has no breadcrumbs [patterns · shell; patterns · Page header].

1. **Page header**: the title and a Mist line; the primary "Start analysis" at the end; the row 50 high.
2. **Stale banner**, when the API marks the list stale (section 8).
3. **Runs**, a table frame (`cs-tablewrap`) across the main width:
   - Toolbar, as E6's: padding 14 16 12 20, wraps, gap 12. At the start, the card title "Runs" over a Mist 12/16 hint naming the time zone. At the end, three filters in a row that wraps, gap 12: the state SegmentedControl; the trigger chips; the Day control [board inputs · Filters].
   - Table: 48 rows, a sticky header; it keeps the minimum width of E6's issues table and scrolls sideways in its frame below it (no new value) [patterns · E6].
   - Footer, as E6's: padding 8 12 8 20, a top hairline; the Mist count at the start, a small tertiary "Show more runs" with a chevron at the end.

| Column | Content | Alignment |
| --- | --- | --- |
| Run | The label as a link (500, `primary-text`): "Daily load · 17 Nov", "Ad hoc analysis · 18 Nov"; under it in Mist 12/16 the scope: "All cells · all KPIs", "North cluster · 214 cells · 3 KPIs", "12 cells · all KPIs". Padding 20 at the start, as E6 | start |
| Started | "Scheduled", "From an email" or "By hand"; under it in Mist the time, "06:13" today, "16 Nov · 06:12" before | start |
| Files | "4 files"; with the partial mark, a warning icon and "3 of 4 files" | end, tabular |
| Data health | "92 of 100"; or a dash with its reason | end, tabular |
| Issues found | "31"; under it in 12/16 "4 critical · 11 major · 16 minor", each word in its status colour as on E6 [board E6] | end, tabular |
| State | The state pill | start |

Rows are not click targets as a whole; the label is the link, as on E6 and E7 (inferred).

## 5. Components

- Kit [components; 05 §10]: PageHeader (plain), Button (primary; tertiary sm), SegmentedControl, Chip (filter, `aria-pressed`), the Day control built from IconButton (sm, outline) and Button (secondary sm) as the Inputs board draws it, Table (frame, sticky header, `num` cells), Pill (neutral, success, critical, outline), Link, Tooltip, StaleBanner, Skeleton, LoadingState, EmptyState, ErrorState, Card (phone rows), VisuallyHidden, ResourceView, ActionButton and Gate [06 §6.4, §8]. No new component.
- The Day control's button opens the browser's own date picker (proposed, Q1). The Day control lives in `components/ui/day-filter.tsx`, shared with G1 (P39).
- Code home: feature `analyses` [06 §2.2]: `components/runs-table.tsx`, `components/run-row.tsx`, `components/run-card.tsx` (phone), `components/runs-filters.tsx`, `components/run-state-pill.tsx` (shared with E5); `services/runs-service.ts` with `.mock.ts` and `.http.ts`; `store/runs-store.ts` in the workspace's store registry [06 §6.3]; `hooks/use-runs.ts`; the run label helper in `lib/` (label and scope line, presentation only, shared with E5, E6, D1 and F3; P39); `lib/runs-query.ts` (nuqs parsers). Copy in `analyses` [06 §12].

## 6. Data

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Runs | page of `Run` | — | one row each, newest first by `started_at` | `GET /v1/workspaces/{ws}/runs?state=&trigger=&day=&limit=50&cursor=` (**inferred**: no source lists runs [04 · 9.3]); cursor paging [DID · Conventions] | `features/analyses/mocks/runs.fixtures.ts` · `runsFixtures.list` |
| Run ID | uuid | — | builds the label's link | `data[].id` [DID · Analysis] | `runsFixtures.list` |
| Kind | enum `daily`, `ad_hoc`; `verification` in V1 | — | the label's first part: "Daily load", "Ad hoc analysis" | `data[].kind` [DID · Analysis; 02 · N16] | `runsFixtures.list` |
| Day | date `YYYY-MM-DD`, cut in the workspace zone | — | "17 Nov" in the label; "17 Nov 2025" when the year differs | `data[].day` [DID · Analysis; Conventions] | `runsFixtures.list` |
| Trigger | enum `schedule`, `email`, `manual` | — | "Scheduled", "From an email", "By hand"; the API decides which | `data[].trigger` (**inferred**: `analysis.run` has no such column; Q2) [INV · E1] | `runsFixtures.list` |
| Scope | `{ cells: all, group or list; group_name; cell_count; kpi_count }` | cells, KPIs | the scope line (section 4) | `data[].scope` (**inferred**: what E2 sends) | `runsFixtures.list` |
| Started at | RFC 3339, UTC | — | "06:13" today, else "16 Nov · 06:12", 24-hour, in the workspace zone [05 §4.3] | `data[].started_at` [DID · Analysis] | `runsFixtures.list` |
| Files | integer `file_count`, and `partial { files_loaded, files_expected, load_id }` or null | files | "4 files"; "3 of 4 files" when `partial` is set | `data[].file_count`, `data[].partial` (**inferred**: set when fewer files loaded than the day's expected files, from intake [ARCH · When things go wrong]; E4, Q3) | `runsFixtures.listPartial` |
| Data health | integer 0 to 100, or null with `health_missing { code, text }`; the code is `not_scored_yet` or `file_unreadable` | points of 100 | "92 of 100"; "—" with "Not scored yet" or "Not scored: a file couldn't be read" | `data[].health_score`, `data[].health_missing` [PLAN · Executive summary: "a data-health score on every run"]; the score is the one intake gives for the run's loads | `runsFixtures.list` |
| Issues found | `issue_counts { all, critical, major, minor }` or null with `issues_missing { code, text }`; the code is `not_ranked_yet`, or `stopped_before_ranking` for a run that failed or was cancelled before ranking | issues | "31" and "4 critical · 11 major · 16 minor"; "—" with "Not ranked yet" or "Stopped before ranking" | `data[].issue_counts`, `data[].issues_missing` (**inferred**; E6 shows the same figures [board E6]) | `runsFixtures.list` |
| State | enum `running`, `done`, `failed`, `cancelled`, `superseded` | — | the pill (section 8) | `data[].state` [DID · Analysis]; `cancelled` is **inferred** (E5, Q1) | `runsFixtures.list` |
| Replaced by | uuid or null, with `superseded_by_started_at` | — | the Replaced pill's tooltip, "Replaced by a later run on {date}" | `data[].superseded_by`, `data[].superseded_by_started_at` (**inferred** [DID · Rules the model enforces]); a cancelled run's results are deleted, so it shows no issue counts | `runsFixtures.list` |
| Stale mark | `{ last_file_at, usual_at }` or null; set when no file has arrived for longer than the workspace's stale limit, 26 hours by default | — | the stale banner | the response's `stale` [06 §6.4; 02 · N17] | `runsFixtures.listStale` |
| Next cursor | string or null | — | shows "Show more runs" | `next_cursor` [DID · Conventions] | `runsFixtures.list` |
| Time zone | IANA zone | — | the hint "Times in Asia/Riyadh · UTC+03:00" | `GET /v1/me` → `workspaces[].time_zone` [0009 · /v1/me] | `lib/session/mocks/me.fixtures.ts` · `meFixtures.engineerNoApprovals` |
| Error | `AppError` | seconds for `retryAfter` | section 8 | problem+json [06 §6.2] | `lib/mock/problem.fixtures.ts` · `problemFixtures.timeout`, `problemFixtures.rateLimited` |

`runsFixtures.list` holds 60 runs from 18 Oct to 18 Nov 2026 for North region, generated on a fixed seed [06 §7], with these fixed rows: "Daily load · 17 Nov", scheduled, started 06:12, finished 06:38, 4 files, 92 of 100, 31 issues (4 critical, 11 major, 16 minor), done [mock-api skill]; "Ad hoc analysis · 18 Nov", by hand, North cluster, 214 cells, 3 KPIs, running; one run from an email; "Daily load · 9 Nov", failed (a file couldn't be read); one cancelled; one replaced after a late file. `runsFixtures.listPartial` adds a run with 3 of 4 files; `runsFixtures.listEmpty` holds none; `runsFixtures.listStale` is the list with the stale mark (last file 17 Nov 06:12, usual time 06:00).

**Filters** (URL, nuqs, defaults left out of the address; the navigation entry's `query` lists them) [06 §3.2, §10; 06b · E1]:

| Parameter | Values | Default | Control |
| --- | --- | --- | --- |
| `state` | `running`, `done`, `failed` | none: all | SegmentedControl. Cancelled and replaced runs show under "All" only (inferred: they are history) |
| `trigger` | `schedule`, `email`, `manual`; several, comma-separated | none | Chips |
| `day` | `YYYY-MM-DD` | none: "Any day" | The Day control |

- Paging: 50 a page, the source's example size [DID · Conventions]; "Show more runs" appends the next page through `loadMore` [06 §6.4].
- Live updates: the store follows `job.progress` events that name a run, whose `version` is the run's (inferred: 07 §8 names `job.progress` but not its resource) and refetches the pages loaded so far, keeping the rows on screen; a burst folds into one refetch [06 §6.5]. A run started elsewhere appears at the top.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Open a run | The run's label; on phones the card's title | E5 for `running`, `failed`, `cancelled`; E6 for `done`, `superseded` (inferred) | `analyses.read` | none | The page opens | A9 when the run no longer exists (404) [06 §6.2] |
| Start analysis | Primary "Start analysis"; the empty state's button | Opens E2 [06b · E2] | `analyses.run` | none | E2 opens | Disabled with its reason from `required_roles`, such as "Engineers and workspace admins can start an analysis" [06 §8; 0009 · C13] |
| Filter by state | The SegmentedControl | Sets `?state=` and loads the first page | `analyses.read` | none | The table shows the matching runs; the footer's count follows | The table frame shows the error state |
| Filter by trigger | A chip | Toggles its value in `?trigger=` | `analyses.read` | none | as above | as above |
| Filter by day | The Day control: the day button opens the date picker; Previous and Next step one day; Next is disabled on today, as drawn | Sets `?day=` | `analyses.read` | none | as above | as above |
| Clear the filters | Tertiary "Clear the filters" at the toolbar's end while a filter is set; the filtered empty state | Removes `state`, `trigger` and `day` | `analyses.read` | none | All runs show | — |
| Show more runs | Small tertiary in the footer | Loads the next page | `analyses.read` | none | Rows join at the foot; focus stays on the button | Alert toast "Couldn't load more runs" with "Retry"; the rows shown stay |
| Retry | "Retry" in the error state | Loads the first page again | `analyses.read` | none | The table shows | The error stays, with its reference |

A disabled action stays focusable (`aria-disabled`) and shows its reason on hover and focus [06 §8].

## 8. States

| State | When | Exact copy | Scenario |
| --- | --- | --- | --- |
| Default | runs loaded | Title "Analyses". Line "Every run, whether scheduled, from an email or started by hand". Button "Start analysis". Toolbar "Runs", hint "Times in {zone} · UTC{offset}". SegmentedControl "All" · "Running" · "Done" · "Failed". Chips "Scheduled" · "From an email" · "By hand". Day "Any day", or the day as "17 Nov 2026". Headers "Run" · "Started" · "Files" · "Data health" · "Issues found" · "State". Footer "{count, plural, one {Showing # run} other {Showing # runs}}" · "Show more runs" | default |
| State pills | per row | Running: neutral pill, clock icon, "Running". Done: success pill, circle with a check, "Done". Failed: critical pill, circle with a cross, "Failed". Cancelled: outline pill, circle with a slash, "Cancelled". Replaced: outline pill, history icon, "Replaced", tooltip "Replaced by a later run on {date}" [05 §3.3]; the last two icons are proposed (Q4) | default |
| Dashes | a figure is missing | "—", with its reason in a tooltip and in the cell's accessible name: "Not scored yet", "Not scored: a file couldn't be read", "Not ranked yet", "Stopped before ranking" [05 §4.3; board tables] | default |
| Loading | first load | The toolbar's controls render; the table shows eight skeleton rows in the columns' shape; `aria-busy="true"` on the frame | slow |
| Empty | no run exists | In the frame, the Cards board's form: "No analyses yet" · "Runs appear when the daily report arrives, when an email asks for one, or when someone starts one." · small secondary "Start analysis" (disabled with its reason without `analyses.run`) [02 · P12] | empty |
| Empty, filtered | the filters match nothing | "No runs match these filters" · "Try another state, trigger or day." · small secondary "Clear the filters" | empty, with a filter set |
| Error | the list fails | In the frame: critical icon, "Couldn't load the analyses" · the shared cause line and "Nothing was lost." (06 §9), such as "The request timed out. Nothing was lost." · "Reference {traceId}" · small secondary "Retry". The header and its button keep working | error |
| Error, rate limited | 429 | As Error, with "Too many requests. Try again in {seconds} seconds."; "Retry" waits until then | error, with `problemFixtures.rateLimited` |
| Partial data | a run has fewer files than expected | Its Files cell: warning icon and "3 of 4 files", tooltip "1 expected file didn't arrive; the ranking may change" [DID · States; ARCH · When things go wrong] | partial |
| Stale | the API marks the list stale, 26 hours by default | StaleBanner above the table: "**Stale data.** Last file {date} · {time}, usual time {time}; the report will be late." [board dialogs-and-feedback; 02 · N17] | `runsFixtures.listStale`; reached through the `stale` scenario |
| No permission | no `analyses.read`, or 403 | A8 in place. Without `analyses.run`, "Start analysis" is disabled with its reason | no permission |
| Not applicable | Not enough data, Waiting for approval, Offline, Validation, Success | E1 holds no note, approval or form; a run's own states show on E5 and E6 | — |

## 9. Overlays and emails

- No overlay of its own. The frame's O1 to O4 and O14 (C1); O11 stays open over E1 while an upload runs [INV · O11].
- O4's help for this page (proposed): "Each row is one analysis run. Open a run to see its steps or its results."
- No email. No email links here [06b · Emails].

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The columns that hold lists, tables, charts and grids take the room; side columns, forms, menus and dialogs keep their desktop width |
| Desktop, 1280 and up | Section 4; the table fits the 1124 inner width |
| Laptop, 1024 to 1279 | The icon rail; padding 24 [02 · DS4]. The filters wrap under the toolbar's title when they do not fit; the table keeps its minimum width and scrolls sideways in its frame, its header sticky |
| Tablet, 768 to 1023 | The menu sheet; as laptop, the filters on two lines; hit areas 44 on coarse pointers [02 · DS5] |
| Phone, under 768 | The bottom bar; padding 16. "Start analysis" sits under the line at full width. The toolbar stacks: title and hint, the SegmentedControl (scrolls sideways in its track if needed), the chips (wrap), the Day control. Rows become cards as the Tables board draws them (padding 12 × 14, gap 6): the label (600) with the state pill at the end; "Scheduled · 06:13"; "4 files · data health 92 of 100 · 31 issues". "Show more runs" at full width |

Test widths: 1920, 1440, 1280, 1024, 768 and 390 [MP 12].

## 11. Motion

Only the presets of 05 §8 (P42); no list stagger.

| What | Motion | Reduced motion |
| --- | --- | --- |
| Page change | The template's fade with the 8 px rise at `--dur-panel` | The fade alone |
| Segments and chips | Colour at `--dur-fast` when pressed | The same: colour only |
| Rows and pills | New, refreshed or changed rows appear and swap without motion | The same |
| Tooltips | Fade at `--dur-menu` | Instant |
| Toasts | Slide in and out at `--dur-panel` | Fade |
| Skeleton | The export's pulse | Still |

## 12. Accessibility

- `h1` "Analyses". The table has a visually hidden caption "Runs, newest first"; headers are `th scope="col"`; each pill's word carries its meaning without colour [MP 6.11].
- The SegmentedControl is `role="group"` named "State", each button `aria-pressed`. The chips are a group named "How it started", each `aria-pressed`. The Day control is `role="group"` named "Day": "Previous day", "Choose a day, now {day or Any day}", "Next day".
- A dash's reason is in its cell's accessible name ("Data health not scored yet").
- Keyboard order: "Start analysis", the filters, "Clear the filters", each row's label, "Show more runs". Every control shows `--focus-ring`.
- Live region: one polite `role="status"`. After a filter change: "{count, plural, one {Showing # run} other {Showing # runs}}". When a running run in view ends: "{label} {state word}", such as "Ad hoc analysis · 18 Nov done". Nothing on the first load.
- AA in Midnight and Daylight; the frame and cards turn solid under reduced transparency or solid surfaces (P43). At 320 wide the cards reflow with no sideways page scroll.

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | Each row shows the label, scope, trigger with its time, files, data health, issues found and state, with figures right-aligned in tabular numerals | "E1 lists runs with their trigger, files, data health, issues and state" |
| 2 | Runs come newest first, 50 a page; "Show more runs" sends the cursor and appends | "E1 pages through runs with the cursor" |
| 3 | The filters write `state`, `trigger` and `day` to the URL, defaults left out; opening that address shows the same view | Playwright: "E1 keeps its filters in the URL" |
| 4 | A running, failed or cancelled run opens E5; a done or replaced run opens E6 | Playwright: "E1 opens a run at its progress or its results" |
| 5 | A missing figure is a dash with its reason, never 0 | "E1 shows a dash with its reason for a missing figure" |
| 6 | A run with fewer files than expected shows "3 of 4 files" with the warning icon | "E1 marks a run with missing files" |
| 7 | The stale banner shows with the stale mark | "E1 shows the stale banner" |
| 8 | Without `analyses.run`, "Start analysis" is disabled, focusable and gives its reason; without `analyses.read`, A8 renders in place | "E1 explains Start analysis for a role that cannot run" and Playwright: "E1 shows Access denied without analyses.read" |
| 9 | The empty, filtered empty, error and rate-limited states show their copy | "E1 shows its empty and error states" |
| 10 | A `job.progress` event for a run in view refreshes its row without a reload and announces its end once | "E1 refreshes a running row on live events" |
| 11 | At 390 the rows are cards | Playwright: "E1 shows runs as cards on a phone" |
| 12 | No serious or critical axe violation in both themes at 1440, 1024 and 390 | Playwright: "E1 passes accessibility checks in both themes" |

**Settled by ADR 0010 (20 Nov 2026):**

- **Q2 · ADR 0010 (E1-Q2):** (a), plus `started_by` and the starting message's ID; `analysis.run` also gains `kind` (`day` or `scoped`, E2-Q2); `GET /runs` is cursor-paged at 50.

**For a later step:**

- **Q3 · Contract, step 2.5:** the event that refreshes a row (`job.progress` naming its run), and whether the list returns counts per state, as E6 draws counts in its SegmentedControl; this spec shows none.
- **Q4 · Step 2.2:** the icons for Cancelled and Replaced (proposed: lucide `circle-slash` and `history`) join the icon mapping [05 §9].
- **Q5 · For the main thread:** the label "Daily load · {day}" or "Ad hoc analysis · {day}" is shared with E5, E6 (its crumb) and D1, through one helper in `analyses/lib`.

**Settled in the group review (main thread, 20 Nov 2026):**

- **Q1 · What the Day control opens.** The browser's own date input; no new component.

**Built in batch 3.3** (26 Nov 2026):

- Runs come from `runsService.listRuns`; state, triggers and day stay in the address. A run started in the tab is listed first.
- "Start analysis" opens E2 when the list's `allowed_actions` has `start`, else it shows the withheld reason.
- The stale banner follows the list's `stale` shape (switcher: stale).
