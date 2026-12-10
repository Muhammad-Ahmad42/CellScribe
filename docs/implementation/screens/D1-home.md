# D1 · Home

Step 1C · 19 Nov 2026. Sources in brackets use the tags of 06, line 5. **Inferred** and **proposed** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | D1 · Home [INV · D1] |
| Route | `/w/[workspaceId]`, route group `(app)`, inside the app frame (C1); rail area Home, bottom-bar item 1 [06b · D1, Rail areas] |
| Release | MVP (no flag): the header, Today's load, Waiting for you, Latest report and Top issues [INV · D1; 02 · P1]. V1, flag `web_workspace`: the Key KPIs section, the Network health card, and the Top issues link to the Worklist (D2) [06b · Flags; 02 · P1] |
| Label | inferred [INV · D1]; the board is designed [board d1-home]; Top issues in the MVP is decided (P1). Parts carry their own labels below |
| Can see it | Anyone holding any of `loads.read`, `reports.read`, `approvals.read`, `issues.read` in the workspace [06b · D1]: by default Workspace admin, Manager, Reviewer, Engineer and Viewer [07b · 4]. Each card needs its own capability (section 5). With none of them, `/w/[workspaceId]` opens the workspace's start route, or shows A8 when Home is the start route [06 §3.3] |
| Can act on it | Per action (section 7). The web never compares roles [0009 · C13] |

## 2. Reference

- One of the six designed screens: it matches its captures at 1440 in both themes within 0.1 % [MP 3; 05 §14; 02 · P13].
- Board `reference/extracted/boards/d1-home.html`. Screenshots at 1440 × 960: `reference/screenshots/d1-home--midnight.png`, `reference/screenshots/d1-home--daylight.png`. Measurements: `reference/extracted/measurements.json`, key `d1-home`. Pattern "Dashboard · D1 Home" [patterns], the model for every dashboard.
- Built with the release set to V1 [02 · P25]. Captured at V1 with `field` and `manager_pages` off, so the rail matches (C1-5), with the Demo data badge masked (06 Q17), against the reference set without the "V1" tags and with the approved corrections (backlog B3; approved, P58). Until that set exists, the three tag boxes (Key KPIs, Top issues, Network health) and the four added issue links are expected differences [visual-qa].
- **What the MVP hides** [02 · P25]: the "Key KPIs · North region" section (heading and four cards) and the Network health card. Top issues then fills its row, and its link reads "Open results" and opens E6 instead of "Open worklist" (P1). The approvals card lists no V1 item type, since the API returns none with its flag off [F4].
- Departures from the board, all approved and applied in the reference set of B3: every top-issue row links to its issue (approved, P58); "Upload files" is disabled for the Manager, who lacks `files.upload` (approved, P159); the top issues are in rank order, one per episode (approved, P163); the time zone is named without new visible text (approved, P59).

## 3. Purpose, entry points and exits

Show the person each morning what arrived, what it says and what waits for them: today's load with its data-health score, the latest report, the approvals waiting, and the top issues; from V1 the key KPIs and network health [INV · D1; 02 · P1].

- **Entry:** the rail's Home; `/` and O1 when Home is the workspace's `start_route` [F1; 0009 · C13]; the logo in the rail [C1]; "Go to Home" on B7 and A9 [06b · D1].
- **Exits:** E3 (Upload files), E6 (Open today's report, Open results), E5 (a run still going), E4 (Data health), D4 (an issue), E7 and each item's page (approvals), G2 (Preview), J7 (stale data), B5 (the empty workspace); D2 and D6 in V1.

## 4. Layout

### 4.1 Measured at 1440 (Midnight, V1 reference)

Inside C1: main at x 250, 1180 wide, inner 1124, padding 24 × 28 × 40, regions 20 apart; page 1440 × 960 [patterns · shell; measurements].

| Region | Rule [patterns · D1; 05b §7.3] | Measured | Kit and utilities |
| --- | --- | --- | --- |
| Page header, plain | Title and line (gap 2) at the start, actions at the end (gap 8, secondary first), aligned to the bottom; wraps with gap 16 | 1124 × 50 at (278, 89); text 357 × 50; actions 345 × 40 at (1057, 99) | `PageHeader`: `flex flex-wrap items-end justify-between gap-4`; title `text-page-title`; line `text-secondary text-text-muted tabular-nums` |
| Summary row | Grid `repeat(auto-fit, minmax(min(300px, 100%), 1fr))`, gap 16 | 1124 × 188 at y 159; cards 364 × 188 at x 278, 658, 1038 | recipe `grid-fit` with `--container-summary-grid`; `gap-4` |
| Summary card | Card, padding 18 × 20, at least 188 high, a column: head row, body, links pinned to the foot | stack 14 in Today's load, 10 in the other two | `min-h-summary-card-min py-card-block px-card-inline`; `gap-card-loose`, `gap-card-tight`; links `mt-auto -mb-card-links-pull -ms-3` |
| Key KPIs (V1) | A section: heading row 24, gap 12, grid `minmax(min(220px, 100%), 1fr)`, gap 16 | 1124 × 146 at y 367; cards 269 × 110 at y 403, x 278, 563, 848, 1133 | `gap-3`; heading `text-section-heading`; `grid-fit` with `--container-kpi-grid`; card `py-4 px-card-compact-inline gap-1` |
| Bottom row | Flex row that wraps, gap 16, stretched | 1124 × 337 at y 533 | `flex flex-wrap items-stretch gap-4` |
| Top issues | Card with no padding, `flex: 2 1 560px`, clipped; head padding 14 16 12 20; a Table at least 620 wide in a frame that scrolls sideways | 725 × 337 at x 278 | `grow-2 basis-split-main min-w-0 p-0 overflow-hidden`; head `pt-card-head-start pe-4 pb-3 ps-card-inline`; `min-w-card-table`; first cell `ps-card-inline` |
| Network health (V1) | Card `flex: 1 1 300px`, padding 14 × 18 × 16, stack 12 | 383 × 337 at x 1019 | `grow basis-split-side pt-card-head-start px-card-compact-inline pb-4 gap-3`; "Open map" `-me-2` |

### 4.2 Card anatomy [board d1-home]

- **Today's load:** head (title; success Pill "Analysed 06:38"); body row, gap 16: HealthRing 72 (`size-health-ring`, score `text-ring-score`) beside three `text-secondary` lines, gap 2, the first at 600 14; links: tertiary small "Open results" with a trailing chevron, then "Data health".
- **Waiting for you:** the tinted Card; head (title; the count in `text-head-count`); up to three rows, gap 6, `text-secondary`: the type in `font-medium`, " · {label}", the waiting time in Mist at the end (gap 12); the link "Open approvals" with a chevron.
- **Latest report:** head (title; "Next: tomorrow 07:00" in `text-meta-inline` Mist); body row, gap 12: IconTile 40 with `file-spreadsheet`, then the report's title (600) over "Sent 07:00 to the Optimisation team" (`text-secondary` Mist); at the foot (`mt-auto`, gap 8, wraps): secondary small "Excel" and "PDF" with `download`, tertiary small "Preview".
- **Top issues:** head ("Top issues · 17 Nov" in `text-card-heading`; tertiary small link with a chevron at the end); columns Cell (500, a link in `primary-text`), KPI, Now vs normal (`num`, the "vs" part in Mist at 400), 14 days (Sparkline 80 × 24 with its band), Likely cause (Confidence without its meter: the name, then "High · 82%" in Mist), Severity (Pill); five rows of 48.
- **Key KPI card (V1):** the label (`text-label` Mist), with a small critical Pill at the end when the KPI is critical; the value (`text-figure-lg`; a word unit in `text-figure-unit` Mist) with the Sparkline 96 × 28 at the end; the comparison in `text-meta` Mist.
- **Network health (V1):** head (title; tertiary small "Open map"); a `text-meta` Mist line; the Heatmap (label column 72, cells 18 high, gap 3, the first and last dates under it); the legend at the foot (`mt-auto`, gap 6 × 14).

### 4.3 MVP and the layouts states make

- MVP at 1440: header and summary row as measured; Top issues starts at y 367, 1124 wide and about 337 high (worked out from the measured parts); nothing below it.
- A card the person may not see is not rendered; the grid closes up and Top issues takes its row alone (inferred).
- The partial and stale banners sit between the header and the summary row, full width, 20 apart.
- Empty workspace: the header, then `EmptyState` in its full-page form as A8 draws it, centred, in place of every card.

## 5. Components

- Kit [components; 05 §10, §10.1]: PageHeader, Card (tint), Button (primary; secondary and tertiary, small), Pill (success, critical, warning, neutral, outline; small), Confidence, Table, Sparkline, HealthRing, Heatmap and IconTile (P14), Banner (warning), StaleBanner, Tooltip, Toast, Skeleton, LoadingState, EmptyState, ErrorState, VisuallyHidden, `ActionButton` and `Gate` [06 §8].
- Board variants, kit variants under DS6: Confidence without its meter (the cause cell); Pill `sm` (in 05 §10). No new component.
- Icons, proposed and mapped at step 2.2 [05 §9]: `upload`, `file-text`, `circle-check`, `clock`, `circle-x`, `chevron-right`, `file-spreadsheet`, `download`, `octagon-alert`, `triangle-alert`, `inbox`, and the local filled dot and dashed circle.

Who owns what: "Home sets the load, approvals, report and top-issues cards of four features under its own header" [06 §3.1; 02 · P1]. Features never import each other; the route file composes them [06 §2.3; 02 · P39].

| Part | Feature | Store (inferred names, in the workspace registry [06 §6.3]) | Capability |
| --- | --- | --- | --- |
| Header: greeting, date, "Upload files" | `home` | none: `/v1/me` and the clock | `files.upload` for the button |
| Header slots: the data line and "Open today's report"; Today's load | `analyses` | `latest-load-store`, service `loads-service` | `loads.read`; "Open today's report" and "Open results" `analyses.read` |
| Waiting for you | `approvals` | the approvals store that E7 and C1's count use | `approvals.read` |
| Latest report | `reports` | `latest-report-store`, `reports-service` | `reports.read` |
| Top issues | `worklist` | `top-issues-store`, `issues-service` | `issues.read` |
| Key KPIs; Network health (V1) | `network` | `kpi-summary-store`; `network-health-store` | `kpis.read`; `cells.read`, D6's view |

Copy: the header in namespace `home`; each card in its feature's namespace [06 §12].

## 6. Data

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Greeting name | string | — | the first word of `display_name` (inferred, D1-Q8); "Good morning" from 05:00, "Good afternoon" from 12:00, "Good evening" from 18:00, by the workspace's local hour (proposed) | `GET /v1/me` `user.display_name` [06 §5] | `lib/session/mocks/me.fixtures.ts` · `meFixtures.twoWorkspaces` ("Muhammad Aziz", Manager of North region; zone "Asia/Riyadh", as B5's) |
| Today | date | — | "Wednesday 18 Nov 2026" in the workspace zone | the clock; in Phase 3 a fixed fixture clock (D1-Q5) | `lib/mock/clock.fixtures.ts` · `clockFixtures.referenceMorning` (18 Nov 2026 08:40 Asia/Riyadh, 05:40 UTC; proposed) |
| Time zone | IANA name | — | named in the header line's Tooltip, "Times in Asia/Riyadh (UTC+03:00)" (P59) | `/v1/me` `workspaces[].time_zone` | `meFixtures.twoWorkspaces` |
| Latest load: day, arrival | `YYYY-MM-DD`; RFC 3339 UTC | — | "data for 17 Nov arrived at 06:12"; a load that did not arrive today makes the card "Latest load" | `GET /v1/workspaces/{ws}/loads?limit=1`, newest first: path [04 §4]; one day-level answer with the fields below is **inferred** (D1-Q4) | `features/analyses/mocks/loads.fixtures.ts` · `loadsFixtures.referenceDay` (day 2026-11-17, arrived 03:12 UTC) |
| Files, cells | integers | files, cells | "17 Nov · 4 files · 956 cells" (ICU plurals) | the same, `file_count`, `cell_count` | (4, 956) |
| Data health | integer 0 to 100 | points | ring arc and "92"; "Data health 92 of 100" | the same, `health_score` | (92) |
| Run | `id`; `state` `queued`, `running`, `done`, `failed`; `finished_at` | — | the head Pill (section 8): "Analysed 06:38" | the same, `run` (inferred) | (done, 03:38 UTC); `.running`, `.failed`, `.loadFailed` |
| Issues found | integers `total`, `critical`, `major`, `minor` | issues | "31 issues · 4 critical · 11 major": critical in `critical`, major in `warning`, both 500; a zero part is left out (inferred) | the same, `run.issue_counts` (inferred) | (31, 4, 11, 16) |
| Partial and stale | the `partial` mark with `files_loaded`, `files_expected`; the `stale` mark | files | the banners (section 8); stale after 26 hours by default, decided by the API [02 · N17] | the same [06 §6.4] | `.partial` (3 of 4); `.stale` (arrived 17 Nov 06:12) |
| Latest report | `id`; `title` | — | "Daily KPI report · 17 Nov" | `GET /v1/workspaces/{ws}/reports?limit=1`, newest first [04 §4] (order inferred) | `features/reports/mocks/reports.fixtures.ts` · `reportsFixtures.latestDaily` |
| Sending | `status` `generating`, `built`, `waiting_for_approval`, `sent`, `failed`; `sent_at`; `failed_at` (RFC 3339, behind "Delivery failed at {time}"); `recipient_list.name`; `approver_label`; `data_changed_after_sending` | — | "Sent 07:00 to the Optimisation team", and the lines of section 8 | the same (the last three inferred [03 §5]) | (sent, 04:00 UTC, "Optimisation team"); `.generating` (**proposed**), `.heldForApproval`, `.sendFailed`, `.dataChanged` |
| Next send | RFC 3339, or null | — | "Next: today 19:00", "Next: tomorrow 07:00", else "Next: 20 Nov · 07:00"; null: "No schedule" (proposed) | the same, `next_due_at` from its schedule [07b · delivery.schedule] (inferred) | (19 Nov 04:00 UTC) |
| File formats | `xlsx`, `pdf` | — | the two buttons; a PDF is light unless asked [02 · I10] | `GET /v1/workspaces/{ws}/reports/{id}/file?format=` [04 §4] (the parameter inferred) | `reportsFixtures.files` (two small placeholder files) |
| Waiting for you | integer; the oldest three items: `subject_type`, `label`, `requested_at`, `target` | items | count "3"; rows "{Type} · {label}" and "2 h", by E7's rules | `GET …/approvals/summary` `waiting_for_you` and `GET …/approvals?limit=3` [07 §11] (summary inferred, E7 §6) | `features/approvals/mocks/approvals.fixtures.ts` · `approvalsFixtures.summary`, `.waitingForYou` |
| Top issues: day, run | date; uuid; `cell_count` | — | heading "Top issues · 17 Nov"; the MVP link's run | `GET /v1/workspaces/{ws}/issues?one_per_episode=true&limit=5`, ranked [04 §4], one row per episode (P163; the parameter inferred); the latest day by default, `day`, `run_id` and `cell_count` in the answer (inferred) | `features/worklist/mocks/issues.fixtures.ts` · `issuesFixtures.topFive` |
| Issue row | `issue_id`, `cell_name`, `kpi_name`, `value`, `normal`, `unit` | the KPI's unit | "51.5% vs 74.5%"; a word unit after the first figure only, "38 Mbps vs 61", as drawn (proposed); missing: "—" with its reason in a Tooltip, never 0 [05 §4.3] | the same | the board's five rows in rank order (P163), NR_0412_2 first |
| 14 days | 14 daily values; band low and high | the KPI's unit | Sparkline 80 × 24, `aria-hidden` | the same, `trend` (inferred; D2 needs it too) | as drawn |
| Likely cause | `name`, `confidence_word`, `confidence_pct`; or `not_enough_data` | % | "Transport" then "High · 82%" [02 · I9]; outline Pill "Not enough data" | the same | NR_0107_2 has not enough data |
| Severity | enum `critical`, `major`, `minor` | — | Pill with its icon and word [02 · S11] | the same | Critical, Major, Major, Major, Minor |
| Key KPIs (V1) | `kpi_name`, `value`, `unit`, `comparison` (`target` or `normal`, a value), `severity` or null, `trend` | the KPI's unit | "99.2%", "Target 99.0%"; "51.5%", "vs 74.5% normal"; "41 Mbps", "vs 47 Mbps normal" | `GET /v1/workspaces/{ws}/kpis/summary` (**inferred**, V1; D1-Q7) | `features/network/mocks/kpi-summary.fixtures.ts` · `kpiSummaryFixtures.northRegion` |
| Network health (V1) | groups, each with 14 days of `level` 0 to 3 and `critical` | — | Heatmap; "4 Nov", "17 Nov" | `GET /v1/workspaces/{ws}/network-health?days=14` (**inferred**, V1; the same read as D6) | `features/network/mocks/network-health.fixtures.ts` · `networkHealthFixtures.northRegion` |
| Capabilities, flags | — | — | parts shown or disabled | `/v1/me` | `meFixtures.twoWorkspaces`, `.engineerNoApprovals`, `.viewer` (proposed), `.mvpRelease` |
| Error | `AppError` | seconds | section 8 | problem+json [06 §6.2] | `lib/mock/problem.fixtures.ts` · `problemFixtures.timeout`, `.rateLimited`, `.forbidden` |

- Every time on the page is in the workspace zone [06 §12]. The fixture clock makes the export's times hold together: arrival 06:12, analysis 06:38, report 07:00, and E7's waiting times.
- Live updates [06 §6.5; 07 §8]: Today's load follows `job.progress` for its run and `load.failed`; Latest report `report.ready` and `report.sent`; Waiting for you `approval.requested` and `approval.decided`; Top issues `issue.created`; all of them `reset`. A card refetches in place and keeps its data on screen meanwhile [06 §6.4].

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Upload files | Header, secondary | Opens E3 [06b · E3] | `files.upload` (WA, EN) | none | E3 opens | Disabled, reason from `required_roles` on hover and focus [06 §8] |
| Open today's report | Header, primary | Opens E6 for the run of today's load [06b · E6] | `analyses.read` | none | E6 opens | Disabled with "Today's data hasn't arrived yet" when the latest load did not arrive today, or "Couldn't load today's data" after an error |
| Open results; Open progress | Today's load, tertiary | E6 for the run; while it runs or after it fails, "Open progress" opens E5 | `analyses.read` | none | the page opens | Disabled with its reason |
| Data health | Today's load, tertiary | E4 for the load | `loads.read` | none | E4 opens | — |
| Open an approval | A row of Waiting for you | The item's page, as E7's Review | that page's view (E7 §4.2) | none | the page opens | Plain text when not allowed |
| Open approvals | Waiting for you, tertiary | E7 | `approvals.read` | none | E7 opens | — |
| Download Excel; Download PDF | "Excel", "PDF" | Fetches the file through the reports service and saves it; the button shows its loading form | `reports.read` | none | Toast "Excel downloaded · Daily KPI report · 17 Nov", or "PDF downloaded · …" | Alert toast "Couldn't download the Excel file. The request timed out." with "Retry" |
| Preview | Latest report, tertiary | G2 for the report | `reports.read` | none | G2 opens | — |
| Open an issue | A cell name in Top issues | D4 for that issue (P58) | `issues.read` | none | D4 opens | — |
| Open results; Open worklist (V1) | Top issues head | MVP: E6 for `run_id`. V1 with `web_workspace`: D2 for the day [02 · P1] | `analyses.read`; V1 `issues.read` | none | the page opens | — |
| Open map (V1) | Network health head | D6 with `?view=map` | `cells.read`, `web_workspace` | none | D6 opens | — |
| Open the setup checklist | The empty workspace | B5 [06b · B5; INV · B] | `settings.manage` (WA) | none | B5 opens | — |
| Check data sources; Open data health | The stale and partial banners | J7; E4 for the load | `sources.read`; `loads.read` | none | the page opens | Hidden when not allowed |
| Retry | A card's error state | Reloads that card only | as the card | none | the card fills | the error stays, with its reference |

## 8. States

| State | When | Exact copy | Scenario |
| --- | --- | --- | --- |
| Default | every read answers | Title "Good morning, Muhammad". Line "Wednesday 18 Nov 2026 · data for 17 Nov arrived at 06:12". Buttons "Upload files", "Open today's report". Today's load: "Analysed 06:38", "92", "Data health 92 of 100", "17 Nov · 4 files · 956 cells", "31 issues · 4 critical · 11 major", "Open results", "Data health". Waiting for you: "3"; "Note · NR_0412_2" 2 h; "External reply · regulator desk" 40 min; "Compliance pack · week 46" 15 min; "Open approvals". Latest report: "Next: tomorrow 07:00", "Daily KPI report · 17 Nov", "Sent 07:00 to the Optimisation team", "Excel", "PDF", "Preview". Top issues: "Top issues · 17 Nov", "Open worklist" (V1) or "Open results" (MVP); columns "Cell", "KPI", "Now vs normal", "14 days", "Likely cause", "Severity". V1: "Key KPIs · North region"; "Availability" 99.2% "Target 99.0%"; "PSCell change success" 51.5% "Critical" "vs 74.5% normal"; "Downlink throughput" 41 Mbps "vs 47 Mbps normal"; "Call drop rate" 0.7% "vs 0.6% normal"; "Network health", "Open map", "Cells below their own normal, by group and day", "Normal", "Far below normal", "Critical day" [board d1-home] | default |
| Loading | first load | The greeting shows at once; the data part of the line is a 12-high Skeleton; each card is a skeleton in its own shape (the ring as a 72 circle, 12, 24 and 40-high blocks; Top issues its head and five 48-high rows; the heatmap six 18-high bars), `aria-busy="true"` on each [05 §11] | slow |
| Error, one card | that card's read fails | In the card, ErrorState: "Couldn't load today's data", "Couldn't load your approvals", "Couldn't load the latest report", "Couldn't load issues", "Couldn't load the key KPIs" or "Couldn't load network health"; then the shared cause line and "Nothing was lost." (06 §9), such as "The request timed out. Nothing was lost."; "Reference {traceId}"; "Retry". The rest of the page works | error, for one feature or all |
| Rate limited | 429 | As error, with "Too many requests. Try again in {seconds} seconds."; "Retry" waits | `problemFixtures.rateLimited` |
| Empty workspace | no load exists yet [INV · B] | Line "Wednesday 18 Nov 2026". EmptyState, full page, `inbox` icon: title "No data yet". With `settings.manage`: "Finish setup to connect data, upload a first file and set the schedule." and "Open the setup checklist". With `files.upload` only: "Upload a KPI export to see today's load, issues and report here." and "Upload files". Otherwise: "Today's load, issues and report appear here once your workspace admin connects data." and no button. "Open today's report" disabled with "Today's data hasn't arrived yet" | empty |
| Empty, one card | that read is empty | Waiting for you: "Nothing waits for you" · "Items that need your approval appear here." · "Open approvals". Latest report: "No report yet" · "The first report appears here once it is built." · "Open schedules" (J12, `schedules.read`). Top issues: "No issues on 17 Nov" · "All 956 cells stayed within their normal range." · "Open the report" (E6) [board cards] | empty, for one feature |
| Not today | the latest load arrived before today, within 26 hours | Line "Wednesday 18 Nov 2026 · no data has arrived today". The card title reads "Latest load", with that load's figures | `loadsFixtures.earlier` |
| Run going, failed | the run is queued or running; failed; the files did not load | Neutral Pill with `clock` "Analysing", third line "Issues appear when the analysis finishes.", link "Open progress". Critical Pill with `circle-x` "Analysis failed", "No issues: the analysis stopped.", "Open progress". Critical Pill "Load failed", "No analysis ran. Data health shows why." | `.running`, `.failed`, `.loadFailed` |
| Partial data | the load's `partial` mark | Warning Banner under the header: "**Partial data.** 3 of 4 files loaded for 17 Nov; the ranking may change." with tertiary "Open data health" [05 §11] | partial |
| Not enough data | a top issue without a likely cause | Outline Pill with the dashed circle "Not enough data" in its cause cell [board d1-home] | default (NR_0107_2) |
| Stale | the load's `stale` mark [02 · N17] | StaleBanner: "**Stale data.** The last file arrived 17 Nov 2026 · 06:12." with tertiary "Check data sources"; the line reads "· no data has arrived today" | `loadsFixtures.stale` `stale` |
| Waiting for approval | the latest report is held [02 · N1] | In place of the sent line: "Waiting for the assigned reviewer since 06:52" | `reportsFixtures.heldForApproval` |
| Report being built | `status` `generating` | The report card shows a neutral pill with `clock`, "Building", and the line "The report is being built." (**proposed**) | `.generating` |
| Report problems | delivery failed; data changed after sending [03 §5] | Critical icon and "Not sent. Delivery failed at {time}." from `failed_at`, for example 07:05. Warning icon and "Data changed after sending" under the sent line | `.sendFailed`, `.dataChanged` |
| No permission | a card's capability is missing, or its read answers 403 | The card is not rendered (a 403 also refreshes `/v1/me`); a header button shows disabled with its reason; with every card refused and Home the start route, A8 in place [06 §3.3, §8] | no permission, for one feature or all |
| Success | a download finishes | The toasts of section 7 | default |
| Not applicable | Validation, Offline | No form; offline is the field app's [06 §9] | — |

## 9. Overlays and emails

- D1 opens no overlay of its own. The frame's O1 to O4 and O14 apply [C1]. O11 stays open over Home while an upload started on E3 runs [INV · O11].
- No email is sent from D1, and no email links here [06b · Emails]; `/`, O1, B7 and A9 lead here.
- O4's help for Home (proposed): "Home shows today's load, the latest report, what waits for you and the top issues. Each card opens its own page."

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). Network health keeps 383, its 1440 width, beside Top issues; alone in its row it fills it. At 1920 (1464 inside): three summary cards of 477, four KPI cards of 354, Top issues 1065 |
| Desktop, 1280 and up | As measured. At 1280 (984 inside): three summary cards of 317, four KPI cards of 234, Top issues 632 and Network health 336 side by side (worked out from the rules) |
| Laptop, 1024 to 1279 | Icon rail, padding 24. At 1024 (912): summary cards two to a row (448), the third under the first; KPI cards three to a row; Top issues 584 and Network health 312 side by side |
| Tablet, 768 to 1023 | Menu sheet, padding 24 [02 · DS4]. At 768 (720): summary two to a row, KPIs three to a row, Top issues and Network health stacked at full width; the table scrolls sideways in its frame [05 §6.2]; the header still holds one row (718) |
| Phone, under 768 | Bottom bar, padding 16. One column. The header's buttons wrap under the line, full width, stacked, primary last. Top issues becomes a list of cards, as the Tables board draws them: the cell (600) with its severity Pill, then the KPI with "now vs normal", then the cause with its confidence; no sparkline [board tables]. The heatmap keeps its 14 columns, its cells narrowing |

Every control keeps its drawn size and grows its hit area to 44 on coarse pointers [02 · DS5]. Test widths 1920, 1440, 1280, 1024, 768 and 390.

## 11. Motion

Only the presets of 05 §8 (P42); no list stagger.

| What | When | Motion | Reduced motion |
| --- | --- | --- | --- |
| Page content | arriving on Home | The frame's fade with the 8 px rise [C1] | Fade |
| Health ring, sparklines | first render | One line reveal over `--dur-panel`; a live refresh moves to the new value over `--dur-panel` [MP 8.1] | Drawn at once |
| Heatmap | a live refresh | Cell colours change over `--dur-fast` | At once |
| Buttons, links | hover, press | Colour at `--dur-fast` | The same |
| Download | waiting for the file | The button's icon spins (`animate-spinner`) | Still icon |
| Toasts | download feedback | Slide in and out over `--dur-panel` | Fade |
| Skeletons | loading | The export's pulse, 1.6 s | Still |

Cards are not clickable as a whole, so they do not lift [02 · P42].

## 12. Accessibility

- `h1` is the greeting; document title "Home · CellScribe". Each card is a `section` labelled by its `h2`, as the board marks them; "Key KPIs · North region" is an `h2` with each KPI card an `article` labelled by its KPI.
- The ring is `role="img"`, named "Data health 92 out of 100" [board d1-home]. Sparklines are `aria-hidden`, since their row or card states the figures. The heatmap is `role="img"`, named "Heatmap of 6 groups over 14 days, 4 to 17 Nov. Critical days: North on 16 and 17 Nov, Central on 17 Nov." (proposed), with its table view as a visually hidden table of group by day [05 §10.1; DID · Accessibility]; D6 shows the same table to everyone.
- The header line's Tooltip names the zone, and the line's accessible name ends "…, times in Asia/Riyadh" (P59).
- The Top issues frame scrolls sideways at 1440, so it is focusable (`tabindex="0"`), `role="region"`, named "Top issues table", settled (D1-Q3). Column headers have `scope="col"`.
- Visible labels stay at the start of accessible names [WCAG 2.5.3]: "Download Excel", "Download PDF", "Open results for 17 Nov", "Data health for 17 Nov", "Open approvals"; the count reads "Waiting for you, 3 items".
- Status is an icon and a word: severity, "Analysed", "Not enough data", "4 critical", "11 major" [MP 3].
- Keyboard order: the header's buttons, then card by card in reading order, each card's links last. Live data changes are not announced; C1 announces the approvals count. Toasts are `role="status"`, failures `role="alert"`.
- `--focus-ring` on every control; AA in Midnight and Daylight; cards solid under reduced transparency or solid surfaces [02 · P43].

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | At 1440, release V1, the page matches the reference within 0.1 % in Midnight and Daylight, against the set without tags, badge masked | Playwright: "D1 matches the reference at 1440 in both themes (V1)" |
| 2 | The header is 1124 × 50 at (278, 89); the summary cards 364 × 188 at y 159; the KPI cards 269 × 110 at y 403; Top issues 725 and Network health 383 wide, 337 high, at y 533 | Playwright: "D1 places its regions as measured" |
| 3 | At MVP the Key KPIs and Network health are absent from the DOM; Top issues spans 1124 at y 367, and "Open results" opens E6 for its run | "D1 hides the V1 cards at release MVP" |
| 4 | At V1, "Open worklist" opens D2 for the day | "D1 opens the worklist from Top issues in V1" |
| 5 | A card without its capability is not rendered; with none and Home the start route, A8 shows in place | "D1 shows only the cards the person may see" |
| 6 | One feature's error fills only its card, with Retry; the rest keeps working | "D1 keeps the page working when one card fails" |
| 7 | With no load, the empty state offers B5, E3 or nothing, by capability | "D1 shows the empty workspace by capability" |
| 8 | The partial banner names 3 of 4 files with a link to E4; the stale banner names the last arrival | "D1 shows partial and stale data" |
| 9 | Top issues lists five rows in rank order, one per episode (P163); each cell opens its D4; NR_0107_2 shows "Not enough data"; severity shows icon and word | Playwright: "D1 lists the top issues in rank order and opens each one" |
| 10 | Waiting for you shows 3 and the three oldest items; the rail and E7 show the same count | Playwright: "D1, the rail and E7 agree on the approvals count" |
| 11 | Excel and PDF download with their toasts; a failure shows the alert toast with Retry; Preview opens G2 | "D1 downloads the latest report" |
| 12 | The greeting follows the local hour; the line uses the workspace zone and names it in its Tooltip; "Open today's report" is disabled with its reason before today's data | "D1 header greets and dates in the workspace zone" |
| 13 | A running or failed run shows its Pill and "Open progress" to E5 | "D1 shows the run's state on Today's load" |
| 14 | An `approval.decided` event refreshes Waiting for you only | "D1 refreshes one card per live event" |
| 15 | 1920, 1280, 1024, 768 and 390 behave as section 10; at 390 Top issues shows cards and nothing scrolls sideways outside the table | Playwright: "D1 at the test widths" |
| 16 | With reduced motion the ring and sparklines draw at once | "D1 respects reduced motion" |
| 17 | No serious or critical axe violation in both themes, in default, empty, error and partial | Playwright: "D1 passes accessibility checks in both themes" |

**Approved by the user on 20 Nov 2026 (02b §1):**

- **P59 (was D1-Q1):** the zone is named in a tooltip on the page's date or time line and in its accessible name, with no new visible text, on every designed screen.
- **P58 (was D1-Q2):** the reference set of backlog B3 applies the corrections: P3's 'assigned reviewer' wording on E7, and a link on every issue row of D1 and E6; the pixel match stays exact.

**Approved by the user on 24 Nov 2026 (02c §10):**

- **P163:** the top issues are in rank order, one row per episode; the reference, the fixtures and the contract follow.
- **P168:** Key KPIs and Network health stay in the `analyses` feature until D6 (batch 3.8).

**For the architect (02b §1):**

- **D1-Q4 · The load card's read** (joins "The load's grain"). 06b routes E4 by a load holding several files, while the Database and Interface Design keeps one load per file (`intake.load`, "One parse of a file"). D1 needs the day's files, cells, health score and run in one answer. (a) A day-level load with its run summary, read with `loads.read`, as 06b gives the card. (b) The latest run from E1's list, read with `analyses.read`. Recommendation: (a), settled together with E1 and E4.

**For a later step:**

- **D1-Q5 · A fixed fixture clock** (test plan, step 1D): 18 Nov 2026 08:40 Asia/Riyadh, so the greeting, "tomorrow" and every waiting time read as drawn on D1 and E7; 06 §7 has none yet.
- **D1-Q7 · Key KPIs (V1):** which four KPIs, who picks them (J6), the target behind "Target 99.0%", and the endpoint; with the V1 specs.
- **D1-Q8 · The greeting's name.** `/v1/me` has only `display_name`; the greeting takes its first word until the contract (step 2.5) decides on a given-name field.
- The inferred endpoints and fields of section 6 are fixed with the contract at step 2.5.

**Settled in the group review (main thread, 20 Nov 2026):**

- **D1-Q3 · Columns cut off at 1440.** The cut-off columns stay as drawn, in a focusable, named frame that scrolls sideways (05 §1: the screens win on look).
- **D1-Q6 · A `stale` scenario.** The toolbar gains a `stale` scenario (06 §7).
