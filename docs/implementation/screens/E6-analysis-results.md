# E6 · Analysis results

Step 1C · 19 Nov 2026. Sources in brackets use the tags of 06, line 5, with [PLAN · heading] for the Product plan. **Inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | E6 · Analysis results |
| Route | `/w/[workspaceId]/analyses/[runId]`, route group `(app)`, inside the app frame (C1). Query: `?severity=` (`critical`, `major`, `minor`; absent means all); `?group=<groupId>`, from M5 (06 Q16); `?figure=<factId>` (E6-Q3) [06b · E6, Emails] |
| Release | MVP (no flag) [INV · E6]. Built to the reference with the release at V1 [02 · P25]; 4.2 says what the MVP changes. V1 part: "Open episode", which opens D3 under `web_workspace` [06b · D3] |
| Label | confirmed [INV · E6]. The episodes and waiting-notes endpoints, the run's summary and most row fields are **inferred**; section 6 marks each |
| Can see it | `analyses.read`: Readers, that is WA, MG, RV, EN and VW [07b · 4]. Its parts: episodes and issues `issues.read`; notes `notes.read`; the report card `reports.read`. Readers hold all four; a part whose capability is missing is not rendered [06 §8] |
| Can act on it | Open an issue or a note: `issues.read`. Filter: anyone who can see the page. Cause feedback (O8): `issues.label` (EN, RV, MG; approved, P60) (E6-Q2). Download, export (O9) and open the report: `reports.read`. V1: open an episode. Approving a note happens on D4 (`notes.approve`). The web never compares roles [0009 · C13] |

## 2. Reference

Designed: "Result summary · E6 Analysis results" [patterns · E6].
- Board: `reference/extracted/boards/e6-analysis-results.html`.
- Screenshots at 1440: `reference/screenshots/e6-analysis-results--midnight.png` and `--daylight.png`.
- Measurements: `reference/extracted/measurements.json`, key `e6-analysis-results` (page 1440 × 1580).
- Fidelity: both captures match within 0.1 % (P13) at release V1 with `field` and `manager_pages` off (C1-5), against the reference set without release tags and notes, with the approved corrections (backlog B3; approved, P58), with the Demo data badge masked (06 Q17), the viewport at the page height (C1) and the fixture clock `clockFixtures.referenceMorning`, 18 Nov 2026 · 08:40 Asia/Riyadh (D1-Q5).

Where the board and the plan part ways, E6 follows the board and says so:
- The "V1" tags beside "Open episode" are design notes [02 · S3].
- Only the first issue's cell is drawn as a link, since the prototype drew one issue page; E6 links every row, and the reference set of B3 draws them the same way (approved, P58).
- Times carry no visible zone; the zone is named in a tooltip and the accessible name (approved, P59).
- Notes exist for critical and major issues only; a minor issue shows its facts (approved, P62).
- The issues toolbar draws a SegmentedControl, where `patterns.md` says "severity chips"; the board wins.

## 3. Purpose, entry points and exits

Show what one analysis found, ranked by impact, with its network-wide episodes, the notes waiting for review with their number checks, and the report that went out, so the team knows what to open first [INV · E6].

- **Entry points.** E1 (a run) and E5 (a run that ended) [06b · E6]; D1's "Open today's report" and "Open results" [D1 §7]; D4's middle crumb; M5, at the run that was latest when the alert went out, with `?group=` (06 Q16); O3 for a finished analysis [INV · O3].
- **Exits.** D4 from an issue or a note; G2 from "Open the report"; a downloaded file, and O9; E5 from the running or failed banner; E4 and J7 from the partial and stale banners; E1 from the crumb; O8 (E6-Q2); V1: D3.
- E6 shows no note text, so "Data used" and "Not checked" live on D4; here each note shows its number check [INV · E].

## 4. Layout

### 4.1 Desktop, measured at 1440 (Midnight, on the image)

Inside the app frame (C1), rail area Analyses [C1 · 4.1]. Main is padded 20 × 28 × 40 under breadcrumbs, regions 20 apart; the page header has breadcrumbs [patterns · shell, Page header].

| Part | Rule [board E6; 05b] | Measured at 1440 | Kit and utilities |
| --- | --- | --- | --- |
| Header | Crumbs "Analyses / Daily load · 17 Nov"; 8 below, the title row (wraps, ends aligned, space between, gap 16). Title block, gap 2: `h1` "Analysis results · 17 Nov"; "Finished 06:38 · 4 files · 956 cells · data health 92 of 100" (13/20 Mist, tabular). Actions, gap 8: secondary "Download Excel" (`download`), primary "Open the report" (`file-text`) | 1124 × 78 at y 85; crumbs 20; title row 50 at y 113 | `PageHeader`, `Breadcrumbs`, `text-page-title`, `gap-stack-text` |
| Stat cards | A grid, minimum 240, gap 16. Each card 16 × 18, gap 6: label (`text-label` Mist), figure (`text-figure-lg`), one 13/20 line. "Issues found" · "31" · "4 critical · 11 major · 16 minor" (the first two at 500 in `critical` and `warning`, the last in Mist). "Network-wide episodes" · "2" · "32 cells folded into 2 rows" (Mist). "Notes waiting for review" · "6" · "1 for you · 5 for others · 9 approved", on the tinted card. "Number checks" · "147" with "of 148" (`text-figure-unit`, Mist) · `triangle-alert` "1 figure held back" (`warning`, 500, gap 6) | 4 × 269 × 117 at y 183, x 278, 563, 848, 1133 | `grid-fit` with `--container-stat-grid`; `Card` compact (`py-4 px-card-compact-inline gap-stack-tight`); tint |
| Episodes | `section`: `h2` "Episodes" (`text-section-heading`), then 12 below a grid, minimum 420, gap 16 | 1124 × 307 at y 320; heading 24; grid 2 × 554 × 271 at y 356 | `grid-fit` with `--container-episode-grid` |
| Episode card | `article`, card 18 × 20, gap 12. Head: `h3` "Transport drop · ring R-12" and the severity pill. A row wrapping at 16, centred: a 200 × 56 Sparkline, then a `dl` (`auto 1fr`, gap 4 × 14, 13/20, terms in Mist): "When" "16 Nov 01:00 · still open"; "Where" "23 cells on 8 sites"; "KPIs" "PSCell change, SgNB addition, DL throughput". Footer: a hairline, 12 above, wrapping with space between, gap 8: `Confidence` "Likely shared cause: **Transport**", meter 44, "High · 82%" in Mist; tertiary sm "Open episode" with `chevron-right` (V1). The second card: "RRC setup dip · Central", Major, "17 Nov 18:00 to 23:00", "9 cells on 4 sites", "RRC setup success", "Interference", "Medium · 58%" | — | `Card` (`py-card-block px-card-inline gap-3`), `Sparkline`, `gap-x-meta-list`, `Confidence` |
| Issues | A table frame. Toolbar 14 16 12 20, wrapping with space between, gap 12: `h2` "Issues, ranked by impact" (`text-card-heading`) over "Impact is the users or attempts affected on the day" (12/16 Mist); the SegmentedControl "Severity": "All 31", "Critical 4", "Major 11", "Minor 16". The table, at least 1000 wide (its columns need 1053, measured in 3.1), scrolls in its frame. Footer 8 12 8 20, a hairline above: "Showing 8 of 31" (13 Mist, tabular) and tertiary sm "Show all 31 issues" (`chevron-down`) | 1124 × 534 at y 647; toolbar 62; table 421 (its head and 8 rows of 48); footer 49 | `Table`, `min-w-issues-table`, `pt-card-head-start`, `ps-card-inline` |
| Issue columns | "#": `RankBadge` 24, the first cell padded 20, the column 40. "Cell": the name (500; a link, as row 1) over its episode, "Episode R-12" or "On its own" (12/16 Mist). "KPI". "Now vs normal": "51.5% vs 74.5%", the normal in Mist, end-aligned. "Impact": "4,812 failed", end-aligned. "Likely cause": `Confidence` with the family, meter 44 and the percentage in Mist, or the outline pill "Not enough data". "Severity": the pill. "Note": a pill or a Mist line (section 8) | rows 48 | `RankBadge` (`w-rank-column`), `Confidence`, `Pill` |
| Notes and report | A row wrapping at 16, stretched: notes `flex: 2 1 560px`, report `flex: 1 1 300px` | 725 × 288 at x 278 and 383 × 288 at x 1019, y 1201 | `basis-split-main`, `basis-split-side` |
| Notes card | No padding. Head 14 20 10: `h2` "Notes waiting for review" over "Every figure in a note is checked against the source rows before anyone reviews it" (12/16 Mist). A compact table, at least 620 wide: "Note" ("**NR_0412_2** · PSCell change", padded 20); "Number check" (success pill `circle-check` "5 of 5 match", or warning `triangle-alert` "3 of 4 match"); "Reviewer" ("You" at 500, or the approver); "Waiting" ("2 h", end-aligned, Mist); an action column whose header is `VisuallyHidden` "Action", padded 8 at the end: secondary sm "Review" when it waits for you, tertiary sm "Open" otherwise | — | `Card` (`p-0`), `Table` compact, `min-w-card-table`, `pb-card-list-end`, `VisuallyHidden` |
| Report card | Card 16 × 20, gap 14. Head: `h2` "The report" with the success pill "Sent 07:00". A row, gap 12: `IconTile` (`file-spreadsheet`), then "Daily KPI report · 17 Nov" (600) over "To the Optimisation team" (13 Mist). A list, 13/20, gap 6, label in Mist and figure at the end: "Issues in it" 31; "Approved notes" 9; "Marked "pending review"" 6 [02 · N1]. At the foot (`mt-auto`), wrapping at 8: secondary sm "Excel" and "PDF" (`download`), tertiary sm "Open the report" | — | `Card` side (`py-4 px-card-inline gap-card-loose`), `IconTile` |

The sparklines take the board's geometry: the band at y 10 to 22, the episode shaded from x 170 (first card) or 184 (second) to the end, the line at 2, the end dot at r 3 [05b §7.6]. Daylight keeps the geometry on solid surfaces [05 §7]. The board's labels "Excel", "PDF" and "Open episode" keep their drawn words.

### 4.2 What the MVP changes [02 · P25]

| Part | At V1, as drawn | In the MVP | Why |
| --- | --- | --- | --- |
| "Open episode" | On each episode card | Not rendered; the footer keeps the shared cause, and each issue row still names its episode (E6-Q7) | `web_workspace` off |
| Episode "When" | "16 Nov 01:00 · still open"; "17 Nov 18:00 to 23:00" | "16 Nov · still open"; "17 Nov" | daily facts only [DM2]; `analysis.episode_group` keeps days [07b · 1] |
| Episode names | "Transport drop · ring R-12" | "Transport drop · R-12" | no topology; D4-Q8 |

Every MVP value is **proposed**, in `episodesFixtures.day17NovMvp`. The issues, notes and report are the same in both releases.

## 5. Components

- Kit: `PageHeader` with `Breadcrumbs`, `Card` (tint, compact, side, no padding), `Sparkline` with its screen-reader table, `Confidence`, `Pill` (critical, warning, neutral, success, primary, outline), `Button` (primary, secondary, secondary sm, tertiary sm), `SegmentedControl`, `Chip` (removable), `Table` and its compact form, `RankBadge`, `IconTile`, `VisuallyHidden`, `Banner`, `Tooltip`, `Toast`, `Skeleton`, `LoadingState`, `EmptyState`, `ErrorState`, `PartialData`, `StaleBanner`, `ActionButton`, `Gate`, `SectionBoundary` [05 §10, §10.1]. RankBadge, IconTile and VisuallyHidden are approved (P14). No new component.
- Icons, lucide names proposed for the step 2.2 mapping [05 §9]: `download`, `file-text`, `file-spreadsheet`, `chevron-right`, `chevron-down`, `chevron-up`, `octagon-alert`, `triangle-alert`, the filled dot, `clock`, `circle-check`, `circle-x`, `x`, the dashed circle.
- Code home (**inferred**). E6 is `analyses`' page [06 §2.2], and its route places three features' parts side by side, as Home does [06 §3.1; D1]. `analyses`: the header's text and the stat cards (`components/run-results-header.tsx`, `run-stat-cards.tsx`; `services/runs-service.ts`; `store/run-store.ts`; `hooks/use-run.ts`). `worklist`, which owns issues, episodes, notes, O5 and O8: `components/episodes-section.tsx`, `episode-card.tsx`, `run-issues-table.tsx`, `run-issue-row.tsx`, `run-issue-card.tsx` (phones), `run-notes-table.tsx`; `services/episodes-service.ts`, `issues-service.ts`, `notes-service.ts`; `store/run-issues-store.ts`, `run-notes-store.ts`. `reports`: the report card, the download buttons the route places in the header's action slot, and O9 (`components/report-summary-card.tsx`, `report-download-button.tsx`; `services/reports-service.ts`). Each service has `.mock.ts` and `.http.ts`; stores sit in the workspace's registry [06 §6.3]. Copy in `analyses`, `worklist` and `reports` [06 §12].

## 6. Data

Days are `YYYY-MM-DD` in the workspace zone and instants UTC, shown in the zone (06 §12; P59). Figures use tabular numerals with units; a missing value is "—" with its reason on hover, never 0 [components · Table].

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Run | `{ id, kind, day, status, finished_at, file_count, cell_count, health_score, load_id, report_id, superseded_by, failure }`; `status` is `queued`, `running`, `done`, `failed` or `superseded` | files; cells; points of 100 | crumb "Daily load · 17 Nov", named as E1 names runs; title "Analysis results · {day}"; meta "Finished 06:38 · 4 files · 956 cells · data health 92 of 100"; a finish before today adds its date, "Finished 16 Nov · 06:38" (**proposed**) | `GET /v1/workspaces/{workspaceId}/runs/{runId}` [04 §4]: `kind`, `day`, `status`, `finished_at` [DID · Analysis]; the rest **inferred** | `features/analyses/mocks/runs.fixtures.ts` · `runsFixtures.day17Nov` (finished 2026-11-18T03:38Z, as D1's run) |
| Marks | `partial { files_loaded, files_expected }`; `stale { last_file_at }` | files | the strip and the banner (section 8) | the same [06 §6.4] | `runsFixtures.partial`, `.stale` |
| Summary | `issues { all, critical, major, minor }`; `episodes { count, cells }`; `notes` and `figures`, each a composed part `{ status, checked_at, trace_id, value }` (ai's; `status` is `ok` or `unavailable`) whose `value` is `{ waiting, for_you, for_others, approved }` or `{ matched, total, held }`, and null when the part is unavailable (batch 5.3; 07 §5, P155); until batch 5.5 builds approvals `for_you` is 0 and `for_others` equals `waiting` (batch 5.4) | issues; episodes, cells; notes; figures | the four stat cards as drawn; a zero part of "4 critical · 11 major · 16 minor" is left out (as D1); a card whose part is unavailable shows "—" and "Couldn't load the notes" or "Couldn't load the number checks", never zeros; the summary is null for a cancelled run (its results are deleted, O13) | the same → `summary` (**inferred**) | `runsFixtures.day17Nov`, `runsFixtures.notesUnavailable` |
| Episodes | array `{ id, name, severity, start, end, cell_count, site_count, kpi_short_names, cause { family, confidence_pct, confidence_word }, spark { values, band, episode_from } }`; `start` and `end` are days in the MVP, instants once hourly facts exist (V1); the list is ordered by severity, then cells (most first), then start (earliest first), then ID, with an opaque keyset cursor (batch 5.3; proposed) | cells; sites; % | the card; "still open" when `end` is null; KPIs joined with ", " | `GET …/episodes?run_id={runId}` (**inferred**: no source endpoint lists episodes [01 · 5.2]; `analysis.episode_group` [07b · 1]) | `features/worklist/mocks/episodes.fixtures.ts` · `episodesFixtures.day17Nov`, `.day17NovMvp`, `.none` |
| Issues page | `data[]`: `{ issue_id, rank, cell_name, episode_name or null, kpi_name, unit, value, normal, missing_reason, impact_count, impact_unit, likely_cause { name, confidence_pct, confidence_word } or `not_enough_data`, severity, note { state, approver_name, waiting_for_you } or null }`; `next_cursor`; `counts { all, critical, major, minor }`; `group { id, name }` or null; `day` and `run_id`, null before any run exists; `note_part { status, checked_at, trace_id }`, whose `unavailable` leaves every row's `note` null (batch 5.3; P155) | the KPI's unit; `impact_unit` is `failed`, `users` or `drops` | "51.5% vs 74.5%", the word unit after the first figure only, "22 Mbps vs 58", as drawn (as D1); impact as a count with its word, never the score [02 · N14]; the confidence word from the API [02 · I9] | `GET …/issues?run_id={runId}&severity=&group=&limit=8&cursor=` [DID · Endpoints, Conventions]; `run_id`, `group`, `counts`, the impact fields and `note` **inferred**; row fields as D1's. With `run_id` the rows are that run's; in the day view (`?day=`, or neither) they are the day's current issues and `run_id` is the lead run, with `counts` following the listed issues (batch 5.3) | `features/worklist/mocks/issues.fixtures.ts` · `issuesFixtures.run17Nov` (the board's 8 rows, row 1 with the ID of D4's `issuesFixtures.nr04122`, then 23 from faker on a fixed seed), `.run17NovNone`, `.run17NovGroup` |
| Notes waiting | array `{ issue_id, cell_name, kpi_short_name, number_check { matched, total }, approver_name, waiting_for_you, requested_at }`, oldest request first, then by the note's creation; until batch 5.5 `approver_name` and `requested_at` are null and `waiting_for_you` is false (batch 5.4) | figures; time waiting | "**NR_0412_2** · PSCell change"; "5 of 5 match"; "You"; "2 h", "40 min" under an hour [board E7], "1 d" from a day (**proposed**) | `GET …/notes?run_id={runId}&state=waiting` (**inferred**; E6-Q6) | `features/worklist/mocks/notes.fixtures.ts` · `notesFixtures.waitingRun17Nov`, `.waitingNone` |
| Report | `{ id, title, status, sent_at, recipient_list { name }, approver_label, data_changed_after_sending, counts { issues, approved_notes, pending_notes } }`; `status` is `generating`, `built`, `waiting_for_approval`, `sent` or `failed` (as D1); `failed_at` (RFC 3339, set when `status` is `failed`, shown in the workspace zone) | issues; notes | "Daily KPI report · 17 Nov"; "To the Optimisation team"; the pill (section 8) | `GET …/reports/{reportId}` [04 §4]; fields **inferred** [02 · N16] | `features/reports/mocks/reports.fixtures.ts` · `reportsFixtures.latestDaily`, `.built`, `.heldForApproval`, `.sendFailed`, `.dataChanged` |
| Report file | a file, `xlsx` or `pdf`; a PDF is light unless asked [02 · S9, I10] | — | a download | `GET …/reports/{reportId}/file?format=` [04 §4] (the parameter **inferred**, as D1) | `reportsFixtures.files` |
| Me | zone, capabilities, flags | — | gates; the zone (P59) | `GET /v1/me` | `lib/session/mocks/me.fixtures.ts` · `meFixtures.twoWorkspaces` (Manager, Asia/Riyadh), `.engineerNoApprovals`, `.viewer`, `.mvpRelease` |

Short KPI names ("PSCell change", "DL throughput") come from the KPI catalogue (`short_name`, **inferred**), else the full name.

Scenarios: default, the fixtures above; notes unavailable `runsFixtures.notesUnavailable`; empty `issuesFixtures.run17NovNone` with `episodesFixtures.none` and `notesFixtures.waitingNone`; partial `runsFixtures.partial`; slow; error (503 on the run, or one part with a per-feature override); no permission (403). Stale is reached through the `stale` scenario. Set in the test: running, failed, superseded, the group filter, the report fixtures. Errors from `lib/mock/problem.fixtures.ts` · `problemFixtures.timeout`, `.rateLimited`, `.forbidden`.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Open an issue | A cell name (every row, P58); the "Waiting for you" pill; "Review" or "Open" in the notes table | Opens D4 [06b · D4] | `issues.read` | none | D4 opens | — |
| Filter by severity | A segment | Sets `?severity=`; the table reloads from its first page and the footer follows | anyone who can see the page | none | Announced "Showing {count} {severity} issues" | The table's error form |
| Clear the group | The chip's remove button, "Remove the group filter" | Removes `?group=`; the table shows the whole run | as above | none | The table reloads | as above |
| Show all | "Show all {n} issues" | Loads the remaining pages, up to 200 each [DID · Conventions], into the table; long lists virtualise (06 §10); the button becomes "Show the top 8" (`chevron-up`) | as above | none | Announced "Showing {n} of {n} issues" | Alert toast "Couldn't load more issues" with the shared cause line and "Retry"; the shown rows stay |
| Give cause feedback | The likely cause in a row (E6-Q2) | Opens O8 for the row's leading cause | `issues.label` and the cause's `allowed_actions` | O8 is the form | O8's | O8's |
| Download Excel | "Download Excel" in the header; "Excel" in the report card | Fetches the file through the reports service and saves it, as D1 does; the button shows its loading form | `reports.read` | none | Toast "Excel downloaded · Daily KPI report · 17 Nov" | Alert toast "Couldn't download the Excel file." with the cause line and "Retry" |
| Export a PDF | "PDF" in the report card | Opens O9 with PDF chosen and Light set [02 · I10] (E6-Q1) | `reports.read` | O9 | O9's | O9's |
| Open the report | Primary "Open the report"; the card's tertiary | Opens G2 for the report | `reports.read` | none | G2 opens | Hidden when the run has no report |
| Open an episode (V1) | "Open episode" | Opens D3 | `issues.read`; `web_workspace` | none | D3 opens | Hidden without the flag |
| See its progress; See what failed | The running or failed banner | Opens E5 for the run | `analyses.read` | none | E5 opens | — |
| Open the newer analysis | The superseded banner | Opens E6 for `superseded_by` | `analyses.read` | none | The page opens | — |
| Open data health; Check data sources | The partial strip; the stale banner | E4 for `load_id`; J7 | `loads.read`; `sources.read` | none | The page opens | Hidden when not allowed (as D1) |
| Retry | A part's error | Reloads that part only | as the part | none | The part fills | The error stays, with its reference |

A disabled action stays focusable and shows its reason on hover and focus, "Needs the {roles} role." from `required_roles` [06 §8].

## 8. States

| State | When | Exact copy | Scenario |
| --- | --- | --- | --- |
| Default | Every read answers | 4.1's copy at V1; 4.2 in the MVP | default |
| Loading | First load | No copy. The header (12, 24, 12 and two 40 blocks); four stat cards (12, 24, 12); two episode cards (a 20 head, a 200 × 56 block beside three 12 lines, a 20 footer); the toolbar and 8 rows of 48; the notes head and 6 rows of 32; the report card (20, a 40 tile beside two lines, three 12 rows, two 32 buttons). `aria-busy="true"` on each part | slow |
| Empty | The run found no issue | Issues card, the Cards board's form: "No issues on 17 Nov" · "All 956 cells stayed within their normal range." · small secondary "Open the report" [05 §11]. Stat lines "None found", "None today", "Nothing waiting", "No figures to check". Episodes do not show. Notes card: "No notes waiting" · "No issue in this run needed a note." | empty |
| Empty, filter | A severity or a group with no issue | "No {severity} issues on 17 Nov", or "No issues in {group} on 17 Nov" · "Choose another severity or show the whole run." · small secondary "Show all issues", which clears both | set in the test |
| Notes all reviewed | Nothing waits | Notes card: "No notes waiting" · "Every note from this run is reviewed." | set in the test |
| Error, page | The run fails: time-out, network, 5xx | In main, the in-card `ErrorState`: "Couldn't load this analysis" · the shared cause line and "Nothing was lost." (06 §9) · "Reference {traceId}" · "Retry" | error |
| Error, one part | One read fails | In that part only: "Couldn't load the episodes", "Couldn't load the issues", "Couldn't load the notes" or "Couldn't load the report" · cause line · "Nothing was lost." · "Retry"; the rest works | error, for one feature |
| Not found | 404 on the run | A9 in place [06 §3.3] | set in the test |
| No permission | No `analyses.read`, or 403 on the run | A8 in place; a part without its capability is not rendered | no permission |
| Partial data | `partial` | `PartialData` strip under the header: "**Partial data.** 3 of 4 files loaded for 17 Nov; the ranking may change." with tertiary sm "Open data health" (as D1) [DID · States] | partial |
| Part unavailable | The notes part did not answer in 2 s, or its step has not run (ai's read; before batch 5.4 it is always so) | The notes and number-check stat cards show "—" with "Couldn't load the notes" and "Couldn't load the number checks"; each row's Note column shows "Not available" in Mist; the issues, episodes and report work as usual (batch 5.3; P155) | `runsFixtures.notesUnavailable` (variant `notesUnavailable`); `issuePagesFixtures.notesNotAvailable` |
| Not enough data | A row without a cause | The outline pill "Not enough data" in Likely cause; "No note written" in Note [board E6] | default (row 7) |
| Stale | `stale` [02 · N17] | `StaleBanner`: "**Stale data.** The last file arrived {date} · {time}." with tertiary sm "Check data sources" (as D1) | `runsFixtures.stale` (the `stale` scenario) |
| Running | `queued` or `running` | Info banner under the header: "**This analysis is still running.** Its results show here when it ends." with secondary sm "See its progress". No other part shows; the page reloads when the run ends | set in the test |
| Failed | `failed` | Critical banner: "**This analysis failed.** {failure}" with secondary sm "See what failed" | set in the test |
| Superseded | `superseded` | Info banner: "**A newer analysis replaced this one.** These results are kept for the record." with tertiary sm "Open the newer analysis" [DID · Rules the model enforces] | set in the test |
| Group filter | `?group=` | A removable `Chip` "Group · {name}" in the toolbar, after the title; the table and the segment counts follow the group; the stat cards, episodes, notes and report stay the run's (06 Q16; E6-Q8) | set in the test |
| Note column | Each row's `note.state` | "Waiting for you": primary pill (`clock`), a link to D4. Waiting for another: neutral pill (`clock`) "{approver}". "Approved": success pill. "Figure held back": warning pill. "Rejected": neutral pill (`x`), **proposed**. "No note written": outline pill. "Minor issues get no note": a 13 px Mist line [board E6] | default |
| Waiting for approval | Notes wait; the report is held | The notes table names who and since when. Report held: neutral pill (`clock`) "Waiting for review" and under the list "Waiting for the assigned reviewer since 06:52" (as D1) [02 · N1] | `reportsFixtures.heldForApproval` |
| Report states | `status` | `generating`: neutral pill (`clock`) "Building" and the line "The report is being built." (**proposed**). `sent`: success pill "Sent {time}". `built`: neutral pill (`clock`) "Not sent yet". `failed`: critical pill (`circle-x`) "Not sent" and the line "Delivery failed at {time}." from `failed_at`, for example 07:05 (as D1). Data changed after sending: `triangle-alert` "Data changed after sending" under the list [03 §5]. No report: "No report for this analysis." in Mist, and the header's two report buttons are not rendered | `reportsFixtures.latestDaily`, `.generating` (**proposed**), `.built`, `.sendFailed`, `.dataChanged`; `runsFixtures.noReport` |
| Success | A download; a filter | The toasts and announcements of section 7 | default |
| Rate limited | 429 | A read: the error form with "Too many requests. Try again in {seconds} seconds."; a download: an alert toast with the same line | `problemFixtures.rateLimited` |
| Not applicable | Validation, Offline | No form; a lost connection is an error [06 §9] | — |

## 9. Overlays and emails

| Overlay | Trigger | Opens | Passed | On close |
| --- | --- | --- | --- | --- |
| O9 Export | "PDF" in the report card (E6-Q1) | A dialog over E6, as O9's spec sets | the report ID; format PDF; theme Light [02 · I10, S9] | Focus returns to "PDF"; the page does not change |
| O8 Cause feedback | The likely cause in a row (E6-Q2) | A dialog over E6, as O8's spec sets | the issue ID and the leading cause's code | That row reloads; focus returns to the cause |
| O5 Figure source | `?figure=` in the address (E6-Q3) | Over E6, as O5's spec sets | the fact ID | The parameter goes |

- The frame's O1 to O4 and O14 (C1). O4's help (**proposed**): "The results of one analysis: issues ranked by the users or attempts affected, the network-wide episodes, the notes waiting for review, and the report."
- Emails: E6 sends none. M5's link opens E6 of the latest run with `?group=` (06 Q16; 06b · Emails).
- Live updates [06 §6.5]: `approval.requested` and `approval.decided` reload the notes table and the notes stat; `report.ready` and `report.sent` reload the report card; `job.progress` for the run reloads the page while it runs; `reset` reloads every part. Data stays on screen while a part reloads [06 §6.4].

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The report card keeps 383, its 1440 width, beside the notes; alone in its row it fills it. At 1920 (1464 inside): four stat cards of 354, two episodes of 724, the issues table 1464 with no sideways scroll, the notes 1065 |
| Desktop, 1280 and up | 4.1. Four stat cards a row from 1304, else three with the fourth under the first. Episodes in two columns. Below 1351 the issues table scrolls sideways in its frame, by 71 at 1280 (measured in 3.1) [05 §6.2]. Notes and report side by side. Padding 28 [02 · DS4] |
| Laptop, 1024 to 1279 | Icon rail, padding 24. Four stat cards from 1120, else three. Episodes in two columns; notes and report side by side; the issues table scrolls in its frame below 1167 |
| Tablet, 768 to 1023 | No rail, padding 24. Three stat cards from 800, else two. Episodes in two columns from 904; notes and report side by side from 924, else the report under the notes. Tables scroll in their frames; hit areas 44 on coarse pointers [02 · DS5] |
| Phone, under 768 | Padding 16. Header actions wrap under the title, each full width. Two stat cards a row from 528, else one. Issue rows become cards [board tables], 8 apart, padding 12 × 14, gap 6, each a link to D4: the rank badge and the cell (600) with the severity pill at the end; the KPI with "51.5% vs 74.5%" at the end (13/20); the cause with its meter and "High · 82%"; "4,812 failed · Waiting for you" in Mist (**proposed**). Cause feedback stays on D4. Notes rows become cards: "NR_0412_2 · PSCell change" (600) with the check pill; "You · waiting 2 h" in Mist; the action full width. The report card as drawn |

## 11. Motion

Only 05 §8's presets (P42); no list stagger.

| What | When | Motion | Reduced motion |
| --- | --- | --- | --- |
| Page | Arrival | The template's fade with the 8 px rise, `--dur-panel` [06 §4] | Fade |
| Sparklines | First render | One line reveal, `--dur-panel`, `ease-enter` | Drawn at once |
| Severity, group, show all | A change | Rows swap in place; the table's height changes at once | The same |
| Segments, buttons, rows | Hover, press | Colour at `--dur-fast`; the table's row hover | The same |
| Phone issue cards | Hover, with a pointer that hovers | Lift to `shadow-overlay` at `--dur-fast`, as clickable cards do (P42) | None |
| O8, O9 | Open, close | Scale 0.98 to 1 with a fade over the plain scrim, `--dur-panel` | Fade |
| Toasts; tooltips | Show, hide | Slide at `--dur-panel`; fade at `--dur-menu` | Fade; instant |
| Skeleton | Loading | The pulse, 1.6 s | Still |

Pills, counts and meters change without motion.

## 12. Accessibility

- **Structure.** `main` holds the `h1`. The stat cards are a list named "Summary"; each card reads its label, figure and line in order. "Episodes" is a `section` with its `h2`, each card an `article` with an `h3`. The issues and notes tables take their `h2` as caption; the report card is a `section` with its `h2`. The document title is "Analysis results · {day} · CellScribe", set once the run loads.
- **Tables.** "#" reads "Rank"; the rank is read. The likely cause names the word the table hides: "Transport, confidence high, 82%". A missing value reads "No value: {reason}". The action column's header is "Action", `VisuallyHidden` as the board's `cs-sr`.
- **Severity control.** `role="group"` named "Severity"; each segment `aria-pressed`, named "Critical, 4 issues".
- **Sparklines.** `role="img"` with a sentence built from the data, as the board's "PSCell change success across the ring, steady for 12 days, then falling sharply on 16 and 17 November" (without "the ring" in the MVP), and a `VisuallyHidden` table after each [DID · Components].
- **Never colour alone.** "4 critical · 11 major" are words; "1 figure held back" and every pill carry an icon and a word [05 §3.3].
- **Keyboard order.** Crumbs; "Download Excel", "Open the report"; "Open episode" (V1); the severity control and the group chip; each row's cell, likely cause (E6-Q2) and note link; "Show all"; the notes' actions; "Excel", "PDF", "Open the report". Stat cards are not focusable. The header's meta line carries the Tooltip and accessible zone of P59.
- **Live region.** One polite `role="status"` for filter, load-more and download messages; toasts are `role="status"`, failures `role="alert"`.
- **Focus, contrast, surfaces.** `focus-visible:focus-ring` on every control; AA in Midnight and Daylight, including `warning` text on its stat card and Mist on glass; cards and table frames turn solid with reduced transparency or "solid surfaces" (P43).
- **Reflow.** At 320 wide nothing scrolls sideways; tablets scroll tables inside their frames.

## 13. Acceptance criteria, tests and open questions

| # | Criterion | Test |
| --- | --- | --- |
| 1 | At 1440 E6 matches the reference in Midnight and Daylight within 0.1 %, with section 2's settings | "E6 matches the reference at 1440 in both themes" |
| 2 | The crumbs, title, meta line and stat cards show the run and its summary; Analyses is current | "E6 shows the run and its summary" |
| 3 | Issues come in rank order with their badges; impact is a count with its unit, never the score; a missing value is a dash with its reason | "E6 ranks issues by impact with counts and units" |
| 4 | A segment sets `?severity=`, reloads from the first page and updates the footer; an address with `?severity=` opens filtered | "E6 filters issues by severity through the address" |
| 5 | `?group=` shows the chip and filters the table and its counts while the summary stays the run's; removing the chip clears it | "E6 filters to a group from the alert email" |
| 6 | "Show all 31 issues" loads the rest and announces it; "Show the top 8" collapses | "E6 shows all issues on request" |
| 7 | Every cell name, the "Waiting for you" pill and every note action open D4 | Playwright: "E6 opens issue analysis from both tables" |
| 8 | The note column and the notes table show each state of section 8 | "E6 shows each note state" |
| 9 | At release MVP "Open episode" is absent and episodes show days | "E6 hides the V1 episode link at the MVP release" |
| 10 | "Download Excel" and "Excel" download the Excel file with its toast; "PDF" opens O9 with Light; "Open the report" opens G2 | "E6 downloads and exports the report" |
| 11 | The report card shows each status's pill and line; with no report, its header buttons are not rendered | "E6 shows the report's state" |
| 12 | Running, failed and superseded runs show their banners and links | "E6 shows running, failed and superseded analyses" |
| 13 | A run with no issue, and a filter with no match, show their empty copy | "E6 shows its empty states" |
| 14 | Partial and stale data show the strip and the banner | "E6 marks partial and stale data" |
| 15 | One failing part shows its error while the others work; a 404 shows A9 and a 403 A8 | "E6 keeps working when one part fails" |
| 16 | A live `approval.decided` reloads the notes and their stat | "E6 refreshes notes on a live decision" |
| 17 | 1920, 1280, 1024, 768 and 390 behave as section 10; under 768 rows become cards | Playwright: "E6 at the test widths" |
| 18 | No serious or critical axe violation in both themes at the test widths | Playwright: "E6 passes accessibility checks in both themes" |

**Approved by the user on 20 Nov 2026 (02b §1):**

- **P62 (was E6-Q4):** notes are written for critical and major issues only; a minor issue shows its facts.
- **P58:** the reference set of backlog B3 applies the corrections: P3's 'assigned reviewer' wording on E7, and a link on every issue row of D1 and E6; the pixel match stays exact.
- **P59:** the zone is named in a tooltip on the page's date or time line and in its accessible name, with no new visible text, on every designed screen.

**Settled by ADR 0010 (20 Nov 2026):**

- **E6-Q5 · ADR 0010 (E7-Q3):** (a); a named approver group owned by `workflow`, managed in J10; the web shows `approver_name` as text, from the API.

**For a later step:**

- **E6-Q6 · Contract (step 2.5):** `GET /episodes?run_id=`; `GET /notes?run_id=&state=waiting`, or the notes inside `GET /reports/{id}`, which returns "drafts with their number-check results" [DID · Endpoints]; the `/issues` parameters and the run's summary.
- **E6-Q7 · "Open episode" in the MVP** is not rendered (4.2). An episode filter for the issues table would be new; recommendation: none until D3 arrives with `web_workspace`.
- **E6-Q8 · The group filter (06 Q16):** the table follows the group and the summary stays the run's; the M5 spec confirms.

**Settled in the group review (main thread, 20 Nov 2026):**

- **E6-Q1 · Downloads and O9.** Excel downloads at once, as drawn; a PDF is exported through O9, which the inventory opens from E6, light by default (I10).
- **E6-Q2 · Opening O8 from E6.** The cause cell is a button that looks as drawn at rest, with hover and focus states, and opens O8, which the inventory opens from E6.
- **E6-Q3 · Figure links on E6.** E6 honours `?figure=` from links; it draws no figure link itself.
- **E6-Q9 · E6 and D7.** 06b's D7 row no longer lists E6.
- **E6-Q10 · Code home.** E6's route composes `analyses`, `worklist` and `reports` parts, as Home does (06 §3.1).
