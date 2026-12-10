# D2 · Worklist

Step 1C · 19 Nov 2026. Sources in brackets use the tags of 06, line 5. **Inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | D2 · Worklist |
| Route | `/w/[workspaceId]/issues`, route group `(app)`, inside the app frame (C1) [06b · D2]. Query: `?day=`, `?sort=`; O15's `?group=`, `?band=`, `?severity=`, `?kpi=`, `?cause=`; `?issue=` for O16 [06b · D2, Overlays]; `?q=` for the search and `?signature=` from D7 in V1 (**inferred**, Q6; D7 · Q2) |
| Release | V1, flag `web_workspace` [06b · Flags; 02 · I1]. Flag off: the rail item is hidden and the route is Page not found (A9) [06 §8]. Triage states are V1 [02 · DM8]. V2: anomaly detection adds a filter [INV · D], behind a flag 06b does not list yet (Q7) |
| Label | confirmed [INV · D2]. The folded episode row's shape, the day list, the search, the assignee list and the triage fields are **inferred**; dismiss, "Add to report", "Download as Excel" and triage on an episode row are **decision** (Q1 to Q4) |
| Can see it | `issues.read`: Workspace admin, Manager, Reviewer, Engineer and Viewer [07b · 4] |
| Can act on it | Pick a day, search, filter (O15), sort, select, preview (O16) and open: `issues.read`. Assign and watch, one or many: `issues.triage`, Engineer [06b · D2; 07b · 4], and each issue's `allowed_actions` [F3]. Dismiss: `issues.triage`, if Q1 keeps it. Add to report: Q2. The web never compares roles [0009 · C13] |

## 2. Reference

Not designed. It follows E6's issues table [patterns · E6] with the Tables board's "Worklist table" [board tables]:

- **E6** gives the table frame, the rank badge and the cell name as a link to D4; screenshots `reference/screenshots/e6-analysis-results--midnight.png` and `--daylight.png`.
- **The Tables board** gives the toolbar ("Find a cell", removable filter chips, "Add filter", "Row height"), the select column, sortable headers with one sorted column, the folded episode row, the 14-day sparkline, the dash with its reason, the footer with its pager, the bulk bar and the phone cards; screenshots `reference/screenshots/tables--midnight.png` and `--daylight.png`.
- **The Inputs board** gives the "Day" control: Previous day, the day, Next day [board inputs].
- The plain page header follows D1 and E7 [patterns · Page header]. The keys come from the worklist wireframe, "j and k move, o opens" [DID · Worklist wireframe]. Empty, error and not-enough-data forms follow the Cards board [02 · P12]; the stale banner the Dialogs and feedback board.

## 3. Purpose, entry points and exits

Let an engineer decide what to work on: the day's issues ranked by the users or attempts affected, network-wide drops folded into one episode row, assigned or watched one at a time or in bulk [INV · D2; DID · Key screens].

- **Morning triage.** The page opens on the latest analysed day; j and k move through it; an issue opens in the preview (O16) or in full (D4); a watched issue stays on tomorrow's list [DID · Morning triage]. Cases and their key "c" are left out [02 · P8].
- **Entry points.** The rail's Worklist item [06b · Rail areas]; "Open worklist" on Home's Top issues card in V1 [board d1-home; 02 · P1]; M5 KPI alert in V1, with `?group=` [06b · Emails]; the worklist link in the agent's daily reply, with `?day=` [PLAN · Reply format] (route **inferred**); D7's "Open issues", with `?signature=` in V1 [D7 · Q2]; a shared address, since filters live in the URL [DID · Site map].
- **Exits.** D4 for an issue (its cell name, or o); D3 for an episode row (its button, or o) [06b · D3]; O16 and O15 over the page; E4 from the data-health strip; J7 from the stale banner; G2, E2 or E3 from the empty states.
- **Frame.** Current rail area: Worklist [06b · Rail areas].

## 4. Layout

Inside C1; main as the shell gives it: at most 1180 wide, padding 24 × 28 × 40, regions 20 apart [patterns · shell; 05 §6.1].

1. **Page header, plain** [patterns · Page header]: the title and a Mist line; at the end the "Day" control [board inputs]: "Previous day" (small outline IconButton), the day as a small secondary button with the calendar icon, which opens the list of analysed days, and "Next day", disabled on the latest analysed day.
2. **Banners**, full width, 12 apart, only when they apply: stale, partial data (the data-health strip), "The worklist changed" (section 8).
3. **Toolbar**, as the Tables board: a row that wraps, gap 8, 40 high: the search input (240 wide, a leading search icon), the active filter chips, the "Add filter" chip, a spacer, the "Row height" SegmentedControl. No download button unless Q3 adds it.
4. **Table**, in a card frame with no padding [patterns · E6]: a sticky header; rows 48 high (32 with "Compact"); the footer row (52 high, `surface-1`, a top hairline) with the count at the start and the pager at the end [board tables].
5. **Keys hint**: a Mist line under the frame, "Keys: j and k move, o opens, Space selects", with `Kbd` marks [DID · Worklist wireframe]; hidden on coarse pointers.
6. **Bulk bar**: centred on the table at the foot of its frame, over the footer row as the board draws it, and sticky to the foot of the viewport while the table is in view (inferred), at `--z-sticky`.

| Column | Content | Align | Sort key (`?sort=`) |
| --- | --- | --- | --- |
| Select | Native checkbox; the header's mixed state uses Radix (P44) | — | — |
| # | RankBadge [05 §10.1] | — | — |
| Cell | The name in 500, a link to D4 [board E6]. Episode row: a leading small IconButton "Show the {count} cells" with a chevron, then "Episode" in 600 and a Mist line "{cells} cells · {days} days" [board tables] | start | `cell` |
| KPI | The KPI's name | start | `kpi` |
| Now vs normal | "51.5% vs 74.5%", the "vs" part in Mist [05 §4.3]; a missing value as the board's dash | end | `deviation` (Q8) |
| 14 days | Sparkline, 96 × 28 as the board draws it, on the normal band [DID · Components] | — | — |
| Likely cause | Confidence: the cause in 500, the meter, "High · 82%" in Mist [board tables; 02 · I9] | start | `cause` |
| Impact | "4,812 failed", the unit in Mist; the unit is `failed`, `users` or `drops`, as E6 [02 · N14] (1C, overlays) | end | `impact`, the default, descending |
| Severity | Pill: Critical, Major, Minor [02 · S11] | start | `severity` |
| Status | "New", "Assigned · you", "Assigned · {name}", "Watching" [board tables] | start | `state` |

- NR_0412_2's impact is D4's: 4,812 failed of 9,930 attempts; its cause shares are D4's, 82, 14 and 4 % (1C, overlays). The Tables board's "2,140 attempts" is sample text.
- Columns never overlap, as the board's own cause and impact cells do at 1440. Below its minimum width the table scrolls inside its frame with Select, # and Cell pinned (proposal, section 5); the cause name truncates with a tooltip [MP 7]. The minimum width is measured at step 2.2 (proposed `min-w-worklist-table`, Q9).

## 5. Components

- **Kit.** PageHeader, IconButton (small, outline), Button (secondary small; tertiary small, with its inverse variant in the bulk bar), Menu (the day list, the assignee and dismiss menus), Input with a leading icon, Chip (removable; "Add filter"), SegmentedControl, Card, Table (sticky header, `num` and `sel` cells, compact rows, sort buttons), Checkbox, RankBadge, Link, Sparkline, Confidence, Pill (critical, warning, neutral, outline), Tooltip, Kbd, BulkBar, Toast, Banner (info, compact), `StaleBanner`, `PartialData`, EmptyState, ErrorState, LoadingState, Skeleton, VisuallyHidden, `ResourceView`, `ActionButton`, `Gate` [components; 05 §10, §10.1; 06 §8].
- **Proposed: Table pinned start columns.** Purpose: keep a row's identity in view while a wide table scrolls sideways in its frame. Variant: `pinStart`, with the number of leading columns; the pinned cells keep the row's own fill and take a `border` hairline at their inline end. Extends the Tables board; adds no token value. D6's table view uses it too.
- **Code home.** Feature `worklist` [06 §2.2]: `components/worklist-table.tsx`, `issue-row.tsx`, `episode-row.tsx`, `worklist-card.tsx` (phones), `worklist-toolbar.tsx`, `day-control.tsx`, `worklist-bulk-bar.tsx`, `assignee-menu.tsx`, `dismiss-menu.tsx`; `services/issues-service.ts`, `triage-service.ts`, `assignees-service.ts` (each with `.mock.ts` and `.http.ts`); `store/worklist-store.ts` and `store/triage-store.ts` in the workspace's store registry [06 §6.3]; `hooks/use-worklist.ts`, `use-worklist-keys.ts`, `use-worklist-query.ts` (nuqs parsers); `lib/worklist-columns.ts`. Copy in `worklist` [06 §12].

## 6. Data

Rows come from `GET /v1/workspaces/{workspaceId}/issues?day=&sort=&limit=25&cursor=` with the filters of section 1 [DID · Endpoints, Conventions, Examples], unless the row names another path; paths below sit under `/v1/workspaces/{workspaceId}`. Fixtures live in `features/worklist/mocks/issues.fixtures.ts`. The default `worklist17Nov` holds 312 issues (13 pages, as the board's footer): the Tables board's seven rows first, in order (the 214-cell episode, NR_0412_2, NR_0388_1, NR_0291_3, NR_0107_2, NR_0614_3, NR_0533_1) [board tables], then 305 from faker on the fixed seed.

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Day | `YYYY-MM-DD`, cut in the workspace zone [DID · Conventions] | — | "17 Nov 2026" on the day button | `day`; without `?day=` the API answers for the latest analysed day (**inferred** [DID · Morning triage]) | `worklist17Nov` (2026-11-17) |
| Analysed days | `YYYY-MM-DD[]`, newest first | — | the day menu, 28 at most (**proposed**) | `GET /runs?kind=daily&status=done` → `data[].day` (**inferred**: no endpoint lists runs [04 · 9.3]; E1 needs one) | `features/worklist/mocks/runs.fixtures.ts` · `dailyRuns28` |
| Row kind | enum `issue`, `episode` | — | picks the row's form | `data[].kind` (**inferred**: the fold needs it [02 · DM4]) | `worklist17Nov` |
| Rank | integer ≥ 1 | — | RankBadge, tabular | `data[].rank` [DID · Examples] | `worklist17Nov` |
| Issue | uuid | — | the D4 link; `?issue=` | `data[].id` | `worklist17Nov` |
| Cell | `{ id, name, site }` | — | "NR_0412_2" in Inter [05 §4] | `data[].cell` [DID · Examples] | `worklist17Nov` |
| KPI | `{ code, name, unit }` | — | "PSCell change success" | `data[].kpi` | `worklist17Nov` |
| Now, normal | numbers or null | the KPI's unit | "51.5% vs 74.5%"; a word unit spaced and given once, "38 Mbps vs 61" [board tables] | `data[].value`, `data[].baseline` | `worklist17Nov` |
| Missing reason | enum `zero_division`, `nil`, `blank`, `outage` | — | "—" with a Mist "/0 in the source", "NIL in the source", "Blank in the source" or "Outage"; tooltip "/0 in the source file" [board tables] | `data[].missing_reason` (**inferred** [DID · Missing values and outages]) | `worklist17Nov` (NR_0533_1) |
| Coverage | `{ hours, of }` | hours | only when partial: a Mist "21 of 24 h" under the value | `data[].coverage` [DID · Examples] | `worklistPartial` |
| Trend | `{ points: (number or null)[14], band: { low, high } }` | the KPI's unit | the sparkline; a null is a gap | `data[].trend` (**inferred** [DID · Components]) | `worklist17Nov` |
| Likely cause | `{ code, label, probability }`, the first of `causes[]` | — | "Transport" | `data[].causes[0]` [DID · Examples] | `worklist17Nov` (Transport, Interference, Capacity, Mobility: the export's; the real list waits for B14 [02 · N15]) |
| Confidence | `{ level: high, medium, low; percent }` | % | "High · 82%"; the word comes from the API, whose cut-offs are still to agree [02 · I9] | `data[].confidence` (**inferred**) | `worklist17Nov` |
| Cause state | enum `named`, `not_enough_data`, `none` | — | the outline pill "Not enough data"; "—" with no value | `data[].cause_state` (**inferred**) | `worklist17Nov` (NR_0107_2, NR_0533_1) |
| Impact | `{ count, unit }`, with `attempts` for NR_0412_2 (9,930) | failed, users, drops (1C, overlays) | "4,812 failed", tabular, thousands separated; the score ranks and is not shown [02 · N14] | `data[].impact_count` (**inferred** [02 · N14]) | `worklist17Nov` |
| Severity | enum `critical`, `major`, `minor` | — | pill with its icon and word | `data[].severity` [DID · Examples; 02 · S11] | `worklist17Nov` |
| State | enum `new`, `assigned`, `watching`; `dismissed` with Q1 | — | the Status words | `data[].state` [DID · Examples; 04b · `workflow.issue_state`] | `worklist17Nov` |
| Assignee | `{ user_id, display_name }` or null | — | "you" for the signed-in person; else the name, truncated with a tooltip | `data[].assignee` (**inferred**: a column of `workflow.issue_state`) | `worklist17Nov` (NR_0412_2: you) |
| Allowed actions | string[]: `assign`, `watch`, `unwatch`; `dismiss` with Q1 | — | wakes the bulk bar's buttons | `data[].allowed_actions` [F3] | `worklist17Nov`; `worklistViewer` (none) |
| Episode row | `{ id, cell_count, days, kpi, value, baseline, trend, cause, confidence, impact_count, severity, state }` | — | as an issue row; its Cell column as section 4 | `data[]` of `kind` `episode`, from `analysis.episode_group` [07b · 1] (**inferred**) | `worklist17Nov` (214 cells, 3 days, 18,400 drops (proposed), Critical, New; the unit follows E6, 1C overlays) |
| Paging | `total`; `next_cursor`, `prev_cursor` | issues | "1–25 of 312 issues · ranked by users or attempts affected"; "Page 1 of 13"; 25 a page [board tables] | `total`, `prev_cursor` (**inferred**); `next_cursor` [DID · Conventions] | `worklist17Nov` |
| Cells checked | integer | cells | the quiet day's line | `cells_checked` (**inferred** [DID · Worklist wireframe]) | `worklistQuietDay` (956 [PLAN · Worked examples]) |
| Day's report | uuid or null | — | the quiet day's "Open the report" | `report_id` (**inferred**) | `worklistQuietDay` |
| Partial mark | `{ missing[], files_loaded, files_expected, load_id }` or null | files | the data-health strip | `partial` [06 §6.4] (shape **inferred**) | `worklistPartial` ("Alarm data"; 3 of 4) |
| Stale mark | `{ last_arrived_at, usual_time }` or null | — | the stale banner; 26 hours by default, the API's [02 · N17] | `stale` [06 §6.4] (shape **inferred**) | `worklistStale` |
| Assignees | `{ user_id, display_name }[]` | — | the Assign menu | `GET /assignees` (**inferred**: the people who hold `issues.triage`, names through `core.member_names` [07b · 3]) | `features/worklist/mocks/assignees.fixtures.ts` · `assigneesNorth` (Sara Nasser, Omer Farooq, Bilal Ahmed, as B6) |
| Signature | `{ family, name }` | — | the chip "Signature: Transport · X2 degradation" | `GET /fault-signatures/{id}` (**inferred**, as D7) | `features/worklist/mocks/fault-signatures.fixtures.ts` · `faultSignaturesSample` (D7) |
| Time zone, user | IANA zone; uuid | — | the zone in the line and the stale banner; "you" | `GET /v1/me` → `workspaces[].time_zone`, `user.id` [0009 · /v1/me] | `lib/session/mocks/me.fixtures.ts` · `meFixtures.engineer` ("Asia/Riyadh"); `meFixtures.viewer` |

- **Writes.** `PATCH /issues/{issueId}` with `{ state, assignee_id, dismiss_reason }` [DID · Endpoints; 04 §4, V1] (fields **inferred**). A bulk action sends one write per issue, or one bulk call (Q10); either way the answer names each issue's result, so a partial failure can be shown, and each row takes the version the answer gives.
- **Live updates.** The worklist store follows `issue.created` [07 §8] and a triage event (**inferred**: 07 §8 names none); a burst folds into one refetch [06 §6.5].
- **Scenarios** [06 §7]: default `worklist17Nov`; empty `worklistQuietDay`; partial `worklistPartial`; slow; error (503); no permission (403). Named after their fixtures, as D8 does: `worklistStale`, `worklistNoRun`, `worklistViewer`. The toolbar's release MVP turns the flag off.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Pick a day | "Previous day", "Next day", or a day in the day menu | Sets `?day=` (left out for the latest); page 1; the selection clears; O16 closes | `issues.read` | none | The table shows the day; the live region says "Showing {day}" | The table's error state; the control keeps the day |
| Find a cell | Typing in "Find a cell", applied after a pause (**proposed** 300 ms) or on Enter | Sets `?q=`; page 1 | `issues.read` | none | Rows narrow; "{count, plural, one {1 issue matches} other {# issues match}}" | As above |
| Add a filter | "Add filter", or an active chip's label | Opens O15 with the current filters (section 9) | `issues.read` | none | O15 opens | O15's own messages |
| Remove a filter | A chip's remove button, "Remove the {filter} filter" [board tables] | Drops that value; page 1 | `issues.read` | none | Rows update; focus moves to the next chip, else "Add filter" | — |
| Sort | A header's sort button | Sets `?sort=`; one sorted column; a second press reverses; figures start descending, text ascending | `issues.read` | none | `aria-sort` moves; "Sorted by {column}, {direction}" | — |
| Row height | "Comfortable" or "Compact" | Rows 48 or 32, kept in the worklist store for the visit and not saved per person [02 · N8] | `issues.read` | none | Rows resize | — |
| Select | A row's checkbox, or Space on the focused row; the header checkbox for the page | Toggles; the bulk bar shows with the count; the header turns mixed | `issues.read` | none | "{count} selected" | — |
| Move | j or Down, k or Up, with focus in the table body | Focus moves to the next or previous row. With O16 beside the table it follows issue rows (`?issue=` replaced in place, not added to the history) and closes on an episode row | `issues.read` | none | The row takes the focus ring | — |
| Preview an issue | A click on an issue row outside its controls, or Enter on the focused issue row | Sets `?issue=`; O16 opens | `issues.read` | none | O16 opens | O16's own states |
| Open | o on the focused row; the cell link; the episode's "Show the {count} cells" | D4 `/issues/[issueId]`, or D3 `/episodes/[episodeId]` [06b · D3, D4] | `issues.read` | none | The page changes | A8 or A9 in place |
| Assign | "Assign" in the bulk bar, then the menu "Assign to": "Assign to me", the people, "Unassign" (inferred) | Writes each selected issue as `assigned` to that person, or back to the state the API gives | `issues.triage` and `assign` in each issue's `allowed_actions` | none: Undo | Toast "{count, plural, one {Issue assigned to {name}} other {# issues assigned to {name}}}", or "… to you", with "Undo"; Status updates; the selection clears | Alert toast "Couldn't assign the issues" with the cause line and "Retry". Partly: "Assigned {done} of {total}. {failed, plural, one {1 issue} other {# issues}} couldn't be changed." with "Retry"; the failed rows stay selected |
| Watch | "Watch" in the bulk bar | Writes `watching`; the issue stays on tomorrow's list [DID · Morning triage] | `issues.triage` and `watch` | none: Undo | Toast "{count, plural, one {Watching 1 issue} other {Watching # issues}}. Watched issues stay on tomorrow's list." with "Undo" | As Assign, "Couldn't watch the issues" |
| Stop watching | "Stop watching", in Watch's place when every selected issue is watched (inferred) | Writes the state the API returns to | `issues.triage` and `unwatch` | none: Undo | Toast "Stopped watching {count, plural, one {1 issue} other {# issues}}" with "Undo" | "Couldn't stop watching the issues" |
| Dismiss (**decision**, Q1) | "Dismiss" in the bulk bar, or d on the focused row: the menu "Dismiss as", "Known outage", "Planned work", "Data error" [DID · Morning triage] | Writes `dismissed` with the reason; the row leaves the list | `issues.triage` and `dismiss` | none: Undo | Toast "{count, plural, one {Issue dismissed} other {# issues dismissed}} · {reason}" with "Undo" | "Couldn't dismiss the issues" |
| Undo | "Undo" in the toast | Writes back each issue's state and assignee from before the action | `issues.triage` | none | Toast "Change undone" | Alert toast "Couldn't undo the change" with "Retry" |
| Add to report (**decision**, Q2) | "Add to report" in the bulk bar [board tables] | As Q2 decides | As Q2 decides | — | — | — |
| Clear the selection | The bulk bar's IconButton "Clear the selection" [board tables] | Clears; the bar leaves | `issues.read` | none | Focus returns to the last focused row | — |
| Page | "Previous page", "Next page" | Loads with the cursor; the selection clears; focus goes to the first row | `issues.read` | none | "Page {n} of {m}" | An inline footer line "Couldn't load the page." with "Retry" |
| Show the latest | "Show the latest" in the changed banner | Reloads the same query; rows still present stay selected | `issues.read` | none | The banner leaves | The table's error state |
| Open data health | Tertiary "Open data health" in the strip | E4 for `partial.load_id` [06b · E4] | `loads.read` | none | E4 opens | Disabled with its reason [06 §8] |
| Open data sources | Tertiary "Open data sources" in the stale banner | J7 [06b · J7] | `sources.read` | none | J7 opens | Disabled with its reason |
| Retry | "Retry" in the error state | Loads the list again | `issues.read` | none | The table appears | The error stays, with its reference |

- A disabled action stays focusable (`aria-disabled`) and shows its reason from `required_roles`, in D4's form, "Needs the {roles} role." (1C, overlays) [06 §8; 0009 · C13]. Without `issues.triage` the bar's buttons are disabled with that reason; selecting still works.
- A 403 on a write refreshes `/v1/me` and disables the buttons with their reason; a 429 shows the alert toast "Too many requests. Try again in {seconds} seconds." [06 §6.2]. A failed write claims nothing beyond the per-issue results the API returns [06 §9].

## 8. States

| State | When | Exact copy | Scenario |
| --- | --- | --- | --- |
| Default | rows loaded | Title "Worklist". Line "{total} issues · ranked by users or attempts affected · days in {zone}". Day "17 Nov 2026", "Previous day", "Next day". Search "Find a cell". Chips "{Filter}: {values}", such as "Severity: Critical, Major" [board tables], "Signature: {family} · {name}"; "Add filter". "Row height": "Comfortable", "Compact". Caption, for screen readers: "Issues on {day}, ranked by users or attempts affected". Headers "#", "Cell", "KPI", "Now vs normal", "14 days", "Likely cause", "Impact", "Severity", "Status". Footer "{from}–{to} of {total} issues · ranked by users or attempts affected", "Page {n} of {m}". Hint "Keys: j and k move, o opens, Space selects". Bulk bar "{count} selected", "Assign", "Watch" | default |
| Loading | first load | The header, day control and toolbar stay; eight rows in skeleton in the row's layout (an 18 square, 12-high bars, a 96 × 28 block for the trend, pill blocks) and the footer's count; `aria-busy="true"` on the table | slow |
| Empty, quiet day | the day has no issue | In the table card, the Cards board's form: "No issues on {day}" · "All {cells} cells stayed within their normal range." · small secondary "Open the report" (G2, with `reports.read`; hidden when no report is named) [board cards] | empty |
| Empty, no match | the filters or the search match nothing | "No issues match these filters" · "Clear a filter or pick another day." · small secondary "Clear filters" | default, with a `?q=` that matches nothing |
| Empty, no analysis | the day has no finished daily run | "No analysis for {day}" · "Pick another day, or start an analysis for this one." · small secondary "Start analysis" (E2, `analyses.run`; disabled with its reason without it) | `worklistNoRun` |
| Error | the list fails | In the table card: critical icon and "Couldn't load the worklist" · the shared cause line and "Nothing was lost." (06 §9), such as "The request timed out. Nothing was lost." · "Reference {traceId}" · small secondary "Retry" | error |
| Rate limited | 429 on the list | As Error, with "Too many requests. Try again in {seconds} seconds."; Retry waits until then | error, with `problemFixtures.rateLimited` |
| No permission | no `issues.read`, or 403 on the list | Access denied (A8) in place [06 §3.3]. Without `issues.triage`: Assign and Watch disabled with the reason | no permission; `worklistViewer` |
| Release off | `web_workspace` off | Page not found (A9) in place; no Worklist item in the rail | the toolbar's release MVP |
| Partial data | `partial` set | The data-health strip, warning icon: "**Some data is missing for {day}.** Alarm data · Missing. 3 of 4 files loaded; the ranking may change." · tertiary "Open data health" [05 §11; DID · States] | partial |
| Not enough data | `cause_state` is `not_enough_data` | Likely cause: outline pill "Not enough data"; tooltip "The data for {cell} can't support a cause, so CellScribe does not guess." [board tables] | default (NR_0107_2) |
| Missing value | `value` is null | "—" with a Mist "/0 in the source", tooltip "/0 in the source file"; Likely cause and Impact "—" [board tables] | default (NR_0533_1) |
| Stale | `stale` set | `StaleBanner`: "**Stale data.** Last file {date} · {time}, usual time {usual} ({zone}). Newer issues may be missing." · tertiary "Open data sources" [05 §11; DID · States] | `worklistStale` |
| Changed | a live event changes the list | Compact info banner above the toolbar: "The worklist changed since it loaded." · tertiary small "Show the latest". Rows do not move until then (inferred: rows moving under j and k would break triage) | `eventsFixtures.issueCreated` (inferred, in C1's events fixtures) |
| Success | a triage write succeeds | The toasts of section 7 | default, then an action |

Waiting for approval, Offline and Validation do not apply: the page holds no approval and no form, and a lost connection is an error [06 §9].

## 9. Overlays and emails

- **O15 Filters.** Opened by "Add filter" or an active chip's label. Passed: the page (D2) and the current `?group=`, `?band=`, `?severity=`, `?kpi=` and `?cause=` [06b · Overlays]. `?period=` does not apply here: the Day control stands in for it (assumed; Q11). On apply O15 writes the query and D2 reloads page 1; on close focus returns to the trigger. `?q=` and `?signature=` are D2's own; O15 leaves them.
- **O16 Issue preview.** Opened by a click on an issue row, or Enter [06b · Overlays]. Passed: `?issue=<issueId>`, so a shared address opens it. Its form is the drawer the Dialogs and feedback board draws over a worklist, with "Close the preview", "Open issue analysis" and "Assign" [board dialogs-and-feedback]. From 1280 it sits beside the table, so j and k keep working; below 1280 it is a drawer [05 §6.2] whose spec sets the focus. On close, `issue` leaves the address, focus returns to the row, and a triage change made in O16 shows in the row.
- O15 and O16 also open from D6 (feature `network`), so where their service and store live is 06 Q20 (Q5).
- The day, assignee and dismiss menus are kit Menus anchored to their buttons, as a Select's list is; they are not counted as overlays (inferred).
- O14 Session ending at the root; the frame's O1 to O4 (C1). O4's help: "The worklist ranks the day's issues by the users or attempts affected. Keys: j and k move, o opens, Space selects."
- **Emails.** D2 sends none. M5 links here with `?group=` in V1 [06b · Emails].

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The columns that hold lists, tables, charts and grids take the room; side columns, forms, menus and dialogs keep their desktop width |
| Desktop, 1280 and up | Section 4. The toolbar on one row; below its minimum width the table scrolls in its frame with Select, # and Cell pinned; O16 beside the table |
| Laptop, 1024 to 1279 | The icon rail; padding 24 [02 · DS4]; the table scrolls in its frame; O16 a drawer over the table's end [05 §6.2] |
| Tablet, 768 to 1023 | The menu sheet; the search takes the first row of the toolbar, the chips and "Row height" wrap under it; the table scrolls in its frame with its pinned columns; targets 44 on coarse pointers [02 · DS5] |
| Phone, under 768 | Padding 16. The day control full width under the line. "Row height" and the keys hint are hidden. Rows become cards [board tables]: the cell name in 600 and the severity pill; the KPI and "51.5% vs 74.5%"; the cause with its confidence; then a Mist line "{impact} · {status}" and a checkbox at the card's start (both inferred, for the bulk bar). The name links to D4; a tap elsewhere opens O16. An episode card reads "Episode · {cells} cells · {days} days" and opens D3. The footer stacks the count over a full-width pager. The bulk bar sits above the bottom bar |

The table and the cards are one list, switched in CSS at `tablet:`, so nothing shifts after hydration [05 §6.2].

## 11. Motion

Only the presets of 05 §8 (P42); no list stagger.

| What | Motion | Reduced motion |
| --- | --- | --- |
| Page | The page-change preset: fade with the 8 px rise, `--dur-panel` [06 §4] | Fade |
| Row hover, selection, focus | Colour at `--dur-fast` | The same |
| Bulk bar | In and out with the toast preset, a slide at `--dur-panel`: it shares the Toast's recipe [05 §10] (inferred) | Fade |
| Toasts | Slide in and out at `--dur-panel` | Fade |
| Menus, tooltips | Fade at `--dur-menu` | Instant |
| Sparklines | Drawn at once with no reveal, so a page of rows does not animate (as D8) | The same |
| Sort, filter, page, day | Rows replace without motion | The same |
| Skeleton | The export's pulse | Still |

O15 and O16 move as their specs say.

## 12. Accessibility

- `main` holds an `h1` "Worklist". The table has its caption, `th` with `scope="col"`, and `aria-sort` on the sorted header only; each sort button is named "Sort by {column}".
- **Rows.** A roving focus over the page's rows (`tabindex="0"` on the focused row, `-1` on the rest); `aria-selected` follows the checkbox, as the board marks it. Checkboxes are named "Select {cell}", "Select the episode" and "Select all issues on this page" [board tables].
- **Keys**, active only while focus is in the table body, so a single-letter key fires nowhere else [WCAG 2.1.4]: j or Down, next row; k or Up, previous; Home and End, first and last row; Space, select; Enter, preview the issue or open the episode; o, open the full page; d, dismiss (Q1). None fires while typing in the search.
- **Focus.** It never hides behind the sticky header or the bulk bar: the frame's scroll padding matches their heights [DID · Accessibility; WCAG 2.4.11]. After a bulk action focus returns to the table.
- **Names.** Severity, status and confidence are words, so no state rests on colour. A missing value reads "No value: /0 in the source". The episode's button reads "Show the {count} cells". Sparklines are hidden from screen readers, as on the board; the series is on D4 with its table view.
- **Live regions.** One polite `role="status"` for the selection count, the day, result counts, sorting and paging; toasts use `role="status"`, failures `role="alert"`. The bulk bar is a `toolbar` named "Bulk actions".
- `--focus-ring` on every control; AA in Midnight and Daylight; the frame, the chips and the cards turn solid under reduced transparency or solid surfaces (P43).

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | With `web_workspace` off the route is A9 and the rail has no Worklist item | Playwright: "D2 is not found with the flag off" |
| 2 | The default list shows the board's seven rows first, with the ten columns, figures right-aligned with units and tabular numerals | "D2 lists the day's issues ranked by impact" |
| 3 | The 214-cell episode is one row, and its button opens D3 | "D2 folds a network-wide drop into one episode row" |
| 4 | A missing value is a dash with its reason, never 0; Not enough data uses the outline pill | "D2 never shows a missing value as zero" |
| 5 | Day, sort, search, filters and `?signature=` live in the URL; opening the address shows the same view | Playwright: "D2 restores its view from the address" |
| 6 | "Add filter" opens O15; removing a chip drops its value and reloads page 1 | "D2 adds and removes filters" |
| 7 | j and k move the focus, Space selects, Enter previews, o opens D4 or D3; none fires while typing in the search | Playwright: "D2 moves through the worklist with j, k and o" |
| 8 | A click or Enter on an issue row opens O16 with `?issue=`; closing it returns focus to the row | Playwright: "D2 previews an issue without leaving the list" |
| 9 | Selecting shows the bulk bar with the count; the header checkbox selects the page and turns mixed | "D2 selects rows for bulk actions" |
| 10 | Assign and Watch write each selected issue, update Status and offer Undo | "D2 assigns and watches issues in bulk" |
| 11 | A partial failure says how many changed and keeps the failed rows selected | "D2 reports a partly failed bulk action" |
| 12 | Without `issues.triage` the bar's buttons are disabled, focusable, with the reason | "D2 explains a triage action the role cannot take" |
| 13 | Quiet day, no match, no analysis, error, partial, stale and changed show their copy | "D2 shows its states" |
| 14 | The pager moves 25 rows at a time and reads "Page {n} of {m}" | "D2 pages through the worklist" |
| 15 | Under 768 rows become cards and the bulk bar sits above the bottom bar | Playwright: "D2 shows issue cards on a phone" |
| 16 | A focused row never hides under the sticky header or the bulk bar | Playwright: "D2 keeps the focused row in view" |
| 17 | No serious or critical axe violation in both themes at 1440, 1024, 768 and 390 | Playwright: "D2 passes accessibility checks in both themes" |

**Before the V1 build:**

- **Q1 · Dismiss.** The worklist wireframe has "d dismisses", with a reason (known outage, planned work, data error) [DID · Worklist wireframe; Morning triage]; 07b names dismiss under `issues.triage` and 04b keeps the reason; the inventory lists assign and watch only [INV · D2]. Options: (a) keep dismiss as section 7 has it; (b) leave it out until approved [02 · N8]. Recommendation: (a): with Cases left out (P8), dismissing is how an engineer closes an issue that needs no work.
- **Q2 · "Add to report".** The Tables board's bulk bar has it and D3's inventory row has "add to the report"; no source says what it does. Options: (a) open O10 New report with the selection's cells, KPIs and day filled in (`reports.create`; O10 belongs to `reports`, so 06 Q20 applies); (b) add the issues to the next daily report (new data and an endpoint); (c) leave it out of D2 and decide D3 alone. Recommendation: (a), answered once for D2 and D3 (D3 · Q1).
- **Q3 · "Download as Excel".** The Tables board draws it in the worklist toolbar; no source names a worklist export. Options: (a) leave it out; (b) export the filtered list (a new endpoint). Recommendation: (a) until a source asks for it.
- **Q4 · Triage on an episode row.** The board lets the episode row be selected ("Select the episode"). Options: (a) an action applies to each member issue, the API fanning out; (b) the episode keeps its own triage state; (c) episode rows cannot be selected. Recommendation: (a): one engineer then owns a network-wide drop.

**Settled by ADR 0010 (20 Nov 2026):**

- **Q5 · ADR 0010 (06 Q20):** O15 and O16 live in `worklist` and D6's route mounts them from one public entry; O10 (owner `reports`) is mounted by D2's and D3's routes.

**For a later step:**

- **Q7 · Anomaly flag.** The V2 anomaly filter here and D5's V2 section need a flag 06b does not list; proposed `anomaly_detection` (V2), for the V2 specs.
- **Q8 · Sorting "Now vs normal".** Values in different units do not compare; the API needs a distance from normal, such as the database design's robust z-score [DID · Rollups and baselines], or the column stays unsorted. For the contract at step 2.5.
- **Q9 · Width.** The table's minimum width is measured at step 2.2; the pinned-columns proposal joins the kit gallery at step 2.3.
- **Q10 · Contract (step 2.5).** The folded list's shape; `total` and `prev_cursor`; one bulk triage call or one per issue; `If-Match` on issues (the database design asks it for cases, notes, KPIs and settings only); the triage event; the runs list, with E1; `GET /assignees`; whether an assignment also opens or updates a ticket once ticketing arrives (V1, J15).
- **Q11 · O15.** Whether its period applies on D2, and whether it gains a state filter, as the wireframe's "New only" chip [DID · Worklist wireframe]: for O15's spec.
- **Q12 · O16.** Whether it also previews an episode row (this spec closes it there): for O16's spec.

**Settled in the group review (main thread, 20 Nov 2026):**

- **Q6 · Query.** 06b's D2 row lists `?q=` and `?signature=`.

**Built in batch 3.8** (7 Dec 2026), on mock data behind its flag:

- Choices made while building and points still open: [notes](../reviews/3.8/notes.md); the endpoints: [contract](../reviews/3.8/contract.md).
- Decisions that wait for approval: P261 to P269 (02c §21).
