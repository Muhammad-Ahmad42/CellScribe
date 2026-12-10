# D8 · Capacity forecast

Step 1C · 19 Nov 2026. Sources in brackets use the tags of 06, line 5. **Inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | D8 · Capacity forecast |
| Route | `/w/[workspaceId]/forecasts`, route group `(app)`, inside the app frame (C1) [06b · D8]. Query: `?group=` [06b · D8]; `?cell=` for the chosen cell and `?view=table` for the chart's table view (**inferred**: the selected item and the view are query parameters [06b · Rules; 06 §10]) |
| Release | V1, flag `web_workspace` [06b · Flags]. With the flag off the route is Page not found (A9) [06 §8]. The next-hour risk needs hourly facts, which arrive in V1 [02 · DM2] and only once the workspace sends hourly data [INV · D8] |
| Label | confirmed [INV · D8; PLAN · Functionality map, Capacity forecast]. The columns beyond weeks until congestion, the trend and the next-hour risk, and both endpoints, are **inferred**; which KPI defines congestion is in no source (Q1) |
| Can see it | `forecasts.read`: Readers, that is Workspace admin, Manager, Reviewer, Engineer and Viewer [07b · 4] |
| Can act on it | Filter by group, pick a cell, switch the view: anyone who can see it. Open a cell (D5): `cells.read`, Readers and Field engineer [07b · 4] |

## 2. Reference

Not designed. It follows "List and queue · E7 Approvals" in its table form, with a side card [patterns · E7]: board `reference/extracted/boards/e7-approvals--waiting-for-others.html`, screenshots `reference/screenshots/e7-approvals--midnight--waiting-for-others.png` and `reference/screenshots/e7-approvals--daylight--waiting-for-others.png`.

- The table's toolbar follows E6's issues table (title, hint, a control at the end) [patterns · E6]; the trend column and the phone cards follow the Tables board's worklist table [board tables].
- The side card's headline, chart and view switch follow D4's "What happened" card [board D4]; its label and value pairs follow E6's episode card ("When · Where · KPIs") [patterns · E6].
- The group select is the Inputs board's "Group" select: "All groups", "North cluster", "South cluster" [board inputs]. The header with breadcrumbs follows E6, D4 and F5 [patterns · Page header].

## 3. Purpose, entry points and exits

Show which cells will reach congestion first, the trend behind each projection and, once hourly data flows, the risk for the next hour, so an engineer acts before complaints [INV · D8; PLAN · Functionality map].

- The forecast is computed by code in the analysis module, one `analysis.forecast` row per cell, kept 90 days [04b · analysis; 03 §3]. The projection works on daily data; the next-hour risk is the hidden Markov model's state, Normal, Busy or Congested, now and for the next hour, and needs hourly data [PLAN · Where CellScribe stands today; Functionality map].
- D8 shows no model-written text: every figure is computed by code [ARCH · Key decisions 10].
- **Entry points.** D5's Capacity tab, with `?cell=`; D6, with `?group=` [06b · D8]; the address typed. No rail item.
- **Exits.** "Open cell page" opens D5 on its Capacity tab (`?tab=capacity`) [06b · D5]; the crumb "Network health" opens D6.
- **Frame.** Current rail area: Network health (inferred: D8 has no rail item and both its entry pages sit in that area; Q5).

## 4. Layout

Inside C1; main as the shell gives it, at most 1180 wide, 20 at the top under breadcrumbs, regions 20 apart [patterns · shell; 05 §6.1].

1. **Page header with breadcrumbs:** crumbs "Network health › Capacity forecast", 8 below them the title, then a Mist meta line [patterns · Page header]. No header action.
2. **Banners**, full width, 12 apart, only when they apply: stale, partial, hourly data (section 8).
3. **Body:** a row that wraps, gap 20, aligned to the top [patterns · E7].
   - **Forecast table**, `flex: 2 1 600px`, in a card frame (`overflow-hidden`) [components · Table]:
     - Toolbar: title "Cells by weeks until congestion" (card heading) with a Mist hint; at the end the "Group" select, bound to `?group=`.
     - Columns: Cell (the name; Mist line "site {site} · {band}"); Weeks to congestion (figure, end-aligned; Mist line "around {date}"); Trend (Sparkline 80 × 24 [05b §7.6]); Now vs limit (end-aligned); Next hour (pill; Mist line "now {state}").
     - Sorted by weeks, soonest first, cells with no projection last: the one sorted column, fixed (Q3). Sticky header; 48-high rows.
     - Footer: a Mist count and "Show more" when another page exists (as B6).
   - **Trend card** `aside`, `flex: 1 1 340px` [05b §7.3], padding 18 × 20, gap 14, for the cell in `?cell=` (the first row when none):
     - Head: the cell name (card heading) and a Mist line with site, band and groups.
     - Headline as D4's: the weeks in `text-figure-lg`, then a 13/20 line naming the KPI, its limit and the date.
     - A SegmentedControl "Chart" · "Table" (`?view=`) [board inputs]; the TrendChart with D4's view box (640 × 196 [05b §7.6]) scaled to the card's width, or its table.
     - Four label and value pairs: Now, Limit, Change a week, Next hour.
     - A tertiary "Open cell page" with its chevron [board D4].

Chart parts: the past points as the KPI line and area (`s-line`, `s-area`); the projection to the limit and the limit line, two proposed parts (section 5); date labels on the x axis, the unit on the y axis; a legend under the chart as D4's.

## 5. Components

- **Kit.** PageHeader with Breadcrumbs, Card, Table (with VisuallyHidden for its caption), Select, SegmentedControl, Sparkline, TrendChart, Pill (critical, warning, outline), Button (tertiary), Tooltip, Banner (info, compact), `StaleBanner`, `PartialData`, `NotEnoughData`, EmptyState, ErrorState, LoadingState, Skeleton, `ActionButton`, `Gate` [components; 05 §10; 06 §8].
- **Proposed: TrendChart reference parts** (shared with D10, which needs `marker`):
  - Purpose: draw a projection, a limit and an event on a KPI chart. The database design's KPI chart draws "changes and alarms as markers", and its chart tokens draw "targets as dashed lines" [DID · Components; Tokens].
  - Variants: `projection`, the KPI line continued in `accent` with the comparison dash (`chart.comparisonDash`, 4 3); `limit`, a horizontal line in `series-2` with the same dash and an end label in `text-axis`; `marker`, a vertical line in `series-2` at `chart.grid` width with a top label in `text-axis`.
  - Extends the Colour board's data on charts (05 §3.4) and the TrendChart (05 §10). It adds no token value.
- **Code home.** Feature `network` [06 §2.2]: `components/forecast-table.tsx`, `components/forecast-row-card.tsx` (phones), `components/forecast-trend-card.tsx`, `components/next-hour-risk.tsx`, `services/forecasts-service.ts` (`.mock.ts`, `.http.ts`; it also reads the groups, Q7), `store/forecasts-store.ts` in the workspace's store registry [06 §6.3], `hooks/use-forecasts.ts`, `hooks/use-forecast-selection.ts`. Copy in `network`.

## 6. Data

Every field below comes from `GET /v1/workspaces/{workspaceId}/forecasts?group=&limit=50&cursor=` (**inferred**: no endpoint reads `analysis.forecast` [04 · 9.3]) unless the row names another. The default fixture is `features/network/mocks/forecasts.fixtures.ts` · `forecastsNorth`: NR_0291_3 first, the export's capacity cell (Downlink throughput 38 Mbps against 61 [board E6]), then 59 rows from faker on a fixed seed. Forecast values the export does not give are **proposed**.

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Cell | integer id; string name | — | "NR_0291_3" in Inter [05 §4] | `data[].cell.id`, `.name` | `forecastsNorth` |
| Site, band, groups | strings | — | Mist line "site 0291 · n78"; the groups in the trend card | `data[].cell.site`, `.band`, `.groups[]` | `forecastsNorth` (North cluster [board inputs]) |
| Congestion KPI | `{ code, name, unit, direction }`, direction `rising` or `falling` | the KPI's | its name in the trend card's line; its unit on every figure | `data[].kpi` (which KPI is Q1) | `forecastsNorth`: Downlink throughput, Mbps, falling (**proposed**) |
| Weeks to congestion | number ≥ 0, or null | weeks | whole weeks, ICU plural: "1 week", "4 weeks"; under 1 "Under 1 week"; 0 "At its limit" (critical pill); null: a dash with its reason | `data[].weeks_to_congestion` | `forecastsNorth` (4) |
| Expected date | `YYYY-MM-DD` or null | — | "around 15 Dec 2026" | `data[].congestion_on` | `forecastsNorth` |
| No projection, reason | enum `not_near_limit`, `not_enough_history`, `no_recent_data` | — | the dash's reason (section 8) | `data[].reason` | `forecastsNorth` (rows 51 to 60); `forecastsNotEnoughHistory` |
| Now, limit | numbers | KPI unit | "38 Mbps vs 30 Mbps", tabular, the "vs" part in Mist [05 §4.3] | `data[].now`, `data[].limit` | `forecastsNorth` (38 from the export; the 30 Mbps limit **proposed**) |
| Change a week | number | KPI unit a week | "−2.1 Mbps a week", with a true minus sign [05 §4.3] | `data[].change_per_week` | `forecastsNorth` |
| Trend | `{ grain, points[] }`; grain `day` or `week`; point `{ period_start, value }` | KPI unit | the row's sparkline and the card's chart; dates "22 Sep" | `data[].trend` | `forecastsNorth` (8 weekly points) |
| Projection | points `{ period_start, value }` | KPI unit | the `projection` part, to the limit | `data[].projection` | `forecastsNorth` |
| Next-hour risk | `{ now, next, hour_start }`, states `normal`, `busy`, `congested`; or null | — | pill and line (section 8); "Next hour from 15:00 {zone}" | `data[].next_hour` [PLAN · Where CellScribe stands today] | `forecastsNorth` (now busy, next congested); null in `forecastsDailyOnly` |
| Data grain | enum `hourly`, `daily` | — | decides the next-hour column and the info banner | `granularity` (**inferred**, as D13) | `forecastsNorth` (hourly); `forecastsDailyOnly` |
| Forecast day | `YYYY-MM-DD` | — | "17 Nov 2026" in the meta line | `as_of_day` | `forecastsNorth` (2026-11-17) |
| Latest load | uuid | — | target of "Open data health" (E4) | `latest_load_id` | `forecastsNotEnoughHistory` |
| Stale mark | `{ last_arrived_at }` or null | — | the stale banner; the 26-hour limit is the API's [02 · N17; 06 §6.4] | `stale` | `forecastsStale` |
| Partial mark | `{ missing_cells }` or null | cells | the partial banner | `partial` [06 §6.4] | `forecastsPartial` |
| Totals and paging | `total`; `next_cursor` | cells | "Showing {shown} of {total} cells"; "Show more"; 50 a page [DID · Conventions] | `total`, `next_cursor` | `forecastsNorth` (60) |
| Groups | array `{ id, name, kind }` | — | Select options after "All groups" | `GET /v1/workspaces/{workspaceId}/groups` (**inferred**; no endpoint lists groups [04 · 9.3]; E2 and O10 need it too) | `features/network/mocks/groups.fixtures.ts` · `groupsNorth` (North cluster, South cluster [board inputs]) |
| Workspace time zone | IANA zone | — | named in the meta line | `GET /v1/me` → `workspaces[].time_zone` [0009 · /v1/me] | `lib/session/mocks/me.fixtures.ts` · `meFixtures.engineer` ("Asia/Riyadh", as B5) |
| Capabilities | `Capability[]` | — | gates "Open cell page" | `GET /v1/me` → `workspaces[].capabilities` | `meFixtures.engineer`; `meFixtures.viewer` |

Scenarios [06 §7, §13]: default `forecastsNorth`; empty `forecastsEmpty`; partial `forecastsPartial`; slow; error (503); no permission (403). Feature scenarios, named after their fixtures as in D13: `forecastsDailyOnly`, `forecastsStale`, `forecastsNotEnoughHistory`.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Filter by group | The "Group" select | Sets `?group=` (left out for "All groups"); reloads page 1; keeps `?cell=` only when that cell is in the group | anyone who can see it | none | The table shows the group; the live region says "{count} cells in {group}" | The table's error state; the select keeps its value |
| Pick a cell | The cell name in a row, a button | Sets `?cell=`; the trend card shows the cell; on phones the card opens under the chosen card | anyone | none | The row takes the selected look; the live region says "Showing {cellName}" | — |
| Switch the view | SegmentedControl "Chart" · "Table" | Sets `?view=table`, or drops it for the chart | anyone | none | The table replaces the chart, same points | — |
| Open a cell (the inventory's "Open a cell") | Tertiary "Open cell page" in the trend card | Opens D5 at `?tab=capacity` [06b · D5] | `cells.read` | none | D5 opens | Disabled with its reason when missing [06 §8] |
| Show more | Tertiary small "Show more" in the footer | Loads the next page with the cursor | anyone | none | Rows added below; focus stays; the live region says "{count} more cells loaded" | An inline row: "Couldn't load more cells." with "Retry" |
| Retry | "Retry" in an error state | Loads the list again | anyone | none | The table appears | The error stays, with its reference |

A disabled action stays focusable (`aria-disabled`) and shows its reason on hover and focus, built from `required_roles` [06 §8; 0009 · C13].

## 8. States

| State | When | Exact copy |
| --- | --- | --- |
| Default | forecast loaded (default scenario) | Crumbs "Network health › Capacity forecast". Title "Capacity forecast". Meta "Forecast from the daily load of {day}. Times in {zone}." Toolbar "Cells by weeks until congestion" · "Projected from each cell's own trend". Select label "Group", first option "All groups". Caption, for screen readers: "Cells by weeks until congestion, {group}". Headers "Cell", "Weeks to congestion", "Trend", "Now vs limit", "Next hour". Footer "Showing {shown} of {total} cells" · "Show more" |
| Trend card | a cell chosen | Head "{cellName}" · "site {site} · {band} · {groups}". Headline "{weeks}" · "until {kpiName} reaches its limit of {limit}, around {date}." Switch "Chart", "Table". Legend "{kpiName}", "Projection", "Limit". Labels "Now", "Limit", "Change a week", "Next hour". Table view headers "Week of", "{kpiName}", "Projected". Button "Open cell page" |
| Next-hour risk | hourly data | Congested: critical pill with the octagon, "Congested". Busy: warning pill with the triangle, "Busy". Normal: the word "Normal" with no pill, calm by default [DID · Principles] (**proposed**, Q4). Mist line "now {state}" |
| No projection | `weeks_to_congestion` null | `not_near_limit`: "—", tooltip "Not heading for its limit". `no_recent_data`: "—", tooltip "No data since {day}". `not_enough_history`: outline pill "Not enough data", tooltip "Too little history to project a trend". The trend card shows `NotEnoughData`: "Not enough data" · "{cellName} has too little history to project a trend. It appears once more days have loaded." |
| Daily data only | `granularity` daily (`forecastsDailyOnly`) | Compact info banner: "**Next-hour risk** appears once hourly data flows. This workspace sends daily data." The Next hour column shows "—" with the tooltip "Needs hourly data", and so does the card |
| Loading | first load (slow scenario) | The meta line, the toolbar, eight table rows and the trend card in skeleton (a 24 line, a block the chart's height, four 16 lines); `aria-busy="true"` |
| Empty | no forecast row (empty scenario) | In the table card, the Cards board's form [02 · P12]: "No forecast yet" · "CellScribe forecasts after each daily analysis. None has run in this workspace yet." · small secondary "Open analyses" (E1, with `analyses.read`; hidden without it). The trend card is hidden |
| Empty in a group | `?group=` set and no row | "No forecast for {group}" · "None of its cells has a forecast yet." · small secondary "Show all groups" |
| Not enough data | every cell lacks history (`forecastsNotEnoughHistory`) | `NotEnoughData` in the table card: outline pill "Not enough data" · "The forecast needs more weeks of daily data than this workspace holds. It appears once enough has loaded." · tertiary "Open data health" (E4 for `latest_load_id`, with `loads.read`) |
| Stale | `stale` set (`forecastsStale`) | `StaleBanner`: "**Stale data.** This forecast is from {day}; the last file arrived {day} · {time} {zone}." [05 §11] |
| Partial data | `partial` set (partial scenario) | Warning banner, the data-health strip: "**{count} cells have no recent data.** They show a dash; the other forecasts are current." |
| Error | the list fails (error scenario) | In the table card: critical icon and "Couldn't load the forecast" · the shared cause line and "Nothing was lost." (06 §9), such as "The request timed out. Nothing was lost." · "Reference {traceId}" when there is one · "Retry". The trend card is hidden |
| Error, groups | the groups read fails | The select offers "All groups" only, with a Mist line "Couldn't load the groups." and a tertiary small "Retry" |
| Unknown cell | `?cell=` names no row | The card shows the first row and `cell` leaves the address; nothing is announced |
| No permission | no `forecasts.read`, or 403 on the list (no-permission scenario) | Access denied (A8) in place. Without `cells.read`, "Open cell page" is disabled with the reason from `required_roles`, such as "Engineers and viewers can open cell pages" |
| Rate limited | 429 | The error state with the line "Too many requests. Try again in {seconds} seconds."; Retry waits until then [06 §6.2] |

Waiting for approval, Offline, Validation and Success do not apply: the page holds no approval, form or write.

## 9. Overlays and emails

- No overlay of its own. O14 Session ending at the root; the frame's O1 to O4 (C1) [06 §4].
- O4's help for this page: "Each cell's trend is projected forward to the week it reaches its limit. The risk for the next hour needs hourly data."
- No email. M5 KPI alert is about groups crossing a limit today, not about forecasts [INV · M5].
- Live updates: the store loads on mount, keeping old data on screen, and reloads when the events store reports a finished daily analysis; the event name is fixed with the contract [06 §6.5].

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The columns that hold lists, tables, charts and grids take the room; side columns, forms, menus and dialogs keep their desktop width |
| Desktop, 1280 and up | The table and the trend card side by side (they need 960) |
| Laptop, 1024 to 1279 | The icon rail; at 1024 the trend card wraps under the table at full width, and the chart scales with it |
| Tablet, 768 to 1023 | The menu sheet; padding 24 [02 · DS4]; the table scrolls inside its frame [05 §6.2]; the card under it; targets 44 for coarse pointers [02 · DS5] |
| Phone, under 768 | The bottom bar; padding 16. The group select full width above the list. Rows become cards [board tables]: the cell name and the next-hour pill on the first line; "{weeks} · around {date}"; "{now} vs {limit}"; the sparkline at the end. The trend card opens under the chosen card, as D13's review card |

## 11. Motion

- The page-change preset (fade, 8 px rise, `--dur-panel`) from the workspace layout [06 §4]; reduced motion: fade.
- The trend card's chart: one line reveal on its first render, the past line then the projection, over `--dur-panel`; choosing another cell or group plays a data transition over `--dur-panel` [05 §8]. Reduced motion: drawn at once.
- Row sparklines are drawn at once, with no reveal, so a page of rows does not animate; no list stagger [02 · P42].
- The selected row's fill changes at `--dur-fast`; the table view swaps without motion. Skeletons pulse, still under reduced motion.

## 12. Accessibility

- `main` holds an `h1` "Capacity forecast"; the breadcrumbs are a `nav` labelled "Breadcrumb".
- The table has its caption and `th` with `scope="col"`. Each row's cell name is a button named "Show the trend for {cellName}", with `aria-pressed` on the chosen one.
- A dash's reason sits in VisuallyHidden text beside it, as well as in the tooltip, which also opens on focus. Pills carry an icon and a word [MP 6.11].
- Each sparkline is `role="img"` with a sentence: "Falling 2.1 Mbps a week, 4 weeks to its limit."
- The trend chart is `role="img"` with a sentence: "{kpiName} on {cellName} over {n} weeks, {change} a week, projected to reach {limit} around {date}." The switch gives its table view [06 §10].
- One polite live region carries the group count, the chosen cell and "Show more".
- Keyboard order: the group select, the rows' buttons, "Show more", then the trend card's switch and "Open cell page".
- `--focus-ring` on every control; AA in Midnight and Daylight, including the chart's lines at 3:1 [05 §13]; the cards turn solid under reduced transparency or solid surfaces (P43).

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | With `web_workspace` off the route is A9 | "D8 is not found with the flag off" |
| 2 | Rows are sorted by weeks, soonest first, with the five columns; figures carry units and tabular numerals | "D8 lists cells by weeks until congestion" |
| 3 | The group select sets `?group=` and reloads; opening that address shows the same view | "D8 filters by group through the address" |
| 4 | The first row fills the trend card; choosing a row sets `?cell=` | "D8 shows the trend behind the chosen cell" |
| 5 | The view switch shows the same points as a table | "D8 shows the trend as a table" |
| 6 | A missing projection is a dash with its reason, never 0 | "D8 never shows a missing projection as zero" |
| 7 | Daily-only data shows the info banner and dashes; hourly data shows Busy and Congested as icon and word | "D8 shows next-hour risk only with hourly data" |
| 8 | "Open cell page" opens D5 on its Capacity tab, and is disabled with its reason without `cells.read` | Playwright: "D8 opens the cell page on its Capacity tab" |
| 9 | Empty, not enough data, stale, partial, error and no-permission states show their copy | "D8 shows its states" |
| 10 | Under 768 rows become cards and the trend card opens under the chosen card | Playwright: "D8 shows cards on a phone" |
| 11 | The chart reveals once, and not at all under reduced motion | "D8 draws the chart without motion under reduced motion" |
| 12 | No serious or critical axe violation in both themes at 1440, 1024 and 390 | Playwright: "D8 passes accessibility checks in both themes" |

**Before the V1 build:**

- **Q1 · The congestion KPI and its limit.** No source names the KPI that defines congestion; the plan says limits come from each cell's baseline and the operator's own rules, not fixed values [PLAN · Where CellScribe stands today]. Options: (a) the operator's threshold on a chosen KPI, kept with the KPI catalogue in J6 (`kpis.manage`); (b) a limit learned per cell from its baseline. Recommendation: (a), the KPI and limits agreed with a senior RF engineer (backlog B14). The fixture's falling Downlink throughput and its 30 Mbps limit are **proposed**.
- **Q2 · How far ahead.** No source gives the forecast's horizon; the database design's forecast table holds "congestion risk per cell for the coming days" where the plan "projects the weeks until each cell reaches congestion" [DID · Table catalogue; PLAN · Functionality map]. Options: (a) a horizon set with the analysis design, named in the toolbar hint; (b) no horizon shown. Recommendation: (a).
- **Q3 · Sorting.** Options: (a) soonest first, fixed; (b) also sortable by "Now vs limit". Recommendation: (a), one sorted column as the Tables board asks.
- **Q4 · Risk colours.** Proposed: Congested critical, Busy warning, Normal a plain word. Recommendation: accept; red stays for the one state that needs action.
- **Q5 · Rail area.** Options: (a) Network health is current, with that crumb; (b) a rail item of its own. Recommendation: (a): the inventory's rail has no forecast item.
- **Q6 (architect) · Endpoints and shape.** `GET /forecasts` and `GET /groups` are **inferred** [04 · 9.3]; `analysis.forecast` has no DDL. Whether the trend points ride in the list (eight points a row) or come per cell is fixed with the contract at step 2.5.
**Settled by ADR 0010 (20 Nov 2026):**

- **Q7 · ADR 0010 (02b §1):** (b); one read-only reader in `lib/reference` for groups, causes, KPIs and bands; writes stay with the owner.

**For a later step:**

- **Q9 · Chart parts.** The TrendChart parts join the kit gallery (step 2.3) before D8 or D10 uses them.

**Settled in the group review (main thread, 20 Nov 2026):**

- **Q8 · Links in.** The D5 and D6 specs place their links with `?cell=` and `?group=`; 06b's D8 row lists `?cell=` and `?view=`.

**Built in batch 3.8** (7 Dec 2026), on mock data behind its flag:

- Choices made while building and points still open: [notes](../reviews/3.8/notes.md); the endpoints: [contract](../reviews/3.8/contract.md).
- Decisions that wait for approval: P261 to P269 (02c §21).
