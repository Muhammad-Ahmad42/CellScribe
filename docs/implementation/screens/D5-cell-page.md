# D5 · Cell page

Step 1C · 19 Nov 2026. Sources in brackets use the tags of 06, line 5. **Inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | D5 · Cell page |
| Route | `/w/[workspaceId]/cells/[cellId]`, route group `(app)`, inside the app frame (C1) [06b · D5]. `cellId` is `net.cell.id`, an integer [04 §1]. Query: `?tab=` overview, kpis, issues, neighbours, changes or capacity; `?kpi=`; `?period=` [06b · D5]; `?view=` day, hour or table and `?day=` for the hour view (**inferred**, Q6) |
| Release | V1, flag `web_workspace` [06b · Flags]. Parts: "By hour" needs hourly facts (V1, and only when the workspace sends them) [02 · DM2]; registered changes in "What changed" need `changes` [06b · Flags]; the Capacity tab is D8's data [D8 §6]. V2: anomaly detection adds a section [INV · D], behind a flag 06b does not list (D2 · Q7) |
| Label | confirmed [INV · D5]. `GET /cells/{id}`, `GET /cells/{id}/series`, `GET /kpis` and `GET /issues` are named [DID · Endpoints]; their filters, the neighbours read, the forecast filter, `sector`, `state` and the verdict's shape are **inferred**. The weekday view waits for N6 (Q3) |
| Can see it | `cells.read`: Workspace admin, Manager, Reviewer, Engineer and Viewer; a Field engineer for assigned cells only [07b · 4] |
| Can act on it | Each tab needs its capability: Overview, Neighbours and handover, What changed `cells.read`; KPIs and baseline `kpis.read` [06b · D5]; Issues and causes `issues.read`; Capacity `forecasts.read`. Open an issue (D4) `issues.read`; a registered change (D10) `changes.read` with `changes`; the capacity forecast (D8) `forecasts.read`; a neighbour (D5) `cells.read`. The web never compares roles [0009 · C13] |

## 2. Reference

Not designed. It follows "Detail and evidence · D4 Issue analysis" [patterns · D4]: the header with breadcrumbs and the meta line "site 0412, sector 2 · n78"; the body's main (600) and side (340) columns; the "What happened" card with its headline ("51.5% vs 74.5% normal for this cell (range 71.8 to 77.2%)"), its 640 × 196 trend chart, normal band, shaded episode and legend [board d4-issue-analysis]; screenshots `reference/screenshots/d4-issue-analysis--midnight.png` and `--daylight.png`.

- The "KPI" select, the "View" control ("By day", "By hour", "Table") and the "Day" control are the Inputs board's [board inputs]. Tabs are the kit's [components · Tabs].
- Lists follow E6's tables; "What changed" uses the Tables board's compact rows, "32 px rows for long logs"; rows become cards on phones [board tables].
- The Capacity tab reuses D8's trend card, with the TrendChart's proposed `projection` and `limit` parts; "What changed" uses its `marker` part, since the database design's KPI chart draws "changes and alarms as markers" [D8 §5; DID · Components].

## 3. Purpose, entry points and exits

Show one cell in full: what it is, how its KPIs run against its own learned normal, its past issues with the engineers' verdicts, its neighbours, what changed around it, and its capacity outlook [INV · D5; PLAN · Functionality map, Web workspace].

- **The normal.** Each cell's baseline per KPI covers the last 28 days without outage days or days with an open change: the median, the 10th and 90th percentiles, the MAD, and a median per local hour [DID · Rollups and baselines]. The hour profile arrives with hourly facts in V1 [02 · DM2]. Weekday is open (N6): this spec assumes the database design's shape, with no weekday profile (Q3).
- **Entry points.** D4 "Open cell page" [board d4]; D2 and D3 [06b · D5]; D6's heatmap rows and site list; D8 "Open cell page", with `?tab=capacity` [D8 §7]; a neighbour on this page; global search in V1 [02 · I7].
- **Exits.** D4 for an issue; D8 with `?cell=` [D8 §3]; D10 for a registered change [06b · D10]; another cell; E4 from "See what is missing"; J9 from the empty neighbour list.
- **Frame.** Current rail area: Network health (inferred, as D8 · Q5: the cell page sits in the database design's Network area [DID · Site map]).

## 4. Layout

Inside C1; main as the shell gives it, 20 at the top under breadcrumbs, regions 20 apart [patterns · shell; 05 §6.1].

1. **Page header with breadcrumbs** [patterns · Page header]: crumbs "Network health › {cell}", the title "{cell}" with the state pill, then the Mist meta line "Site {site} · sector {sector} · {band} · {technology} · {groups}". No header action.
2. **Tabs**, full width, `?tab=` [components · Tabs]: Overview, KPIs and baseline, Issues and causes, Neighbours and handover, What changed, Capacity [INV · D5]. A hidden tab leaves no gap.
3. **Banners**, full width, only when they apply: stale; partial data inside the KPI card.
4. **Tab panel.** D4's body: a row that wraps, gap 16, main `flex: 2 1 600px`, side `flex: 1 1 340px`; a panel with one card gives it the full width.

| Tab | Main | Side |
| --- | --- | --- |
| Overview | "About this cell": a `dl` of Site, Sector, Band, Technology, PCI, Azimuth, Coordinates, Groups, First seen, Last seen | "Issues on {day}": compact rows (KPI, Now vs normal, Severity), each a link to D4; tertiary "Open all issues", which selects the Issues tab |
| KPIs and baseline | One card: the head (title "{kpi} against its normal"; the "KPI" select, the "Period" control and the "View" control, wrapping); the headline as D4's; the chart, or in "By hour" the "Day" control and the day's 24 hours, or in "Table" the tables; the legend | — |
| Issues and causes | A table card: Day, KPI, Now vs normal, Likely cause, Verdict, Severity, Status; newest first; "Show more" | — |
| Neighbours and handover | "Neighbours on {day}": a table of Neighbour, Site, State, Handover success, Attempts | "Findings": one row per finding |
| What changed | One card: the KPI chart over the period with a marker for each change and alarm; under it the compact log (Time, What, Kind, Source); "Show more" | — |
| Capacity | D8's trend card for this cell [D8 §4], with the tertiary "Open the capacity forecast" | — |

The V2 anomaly section takes its place at the foot of the KPIs tab, behind its flag; its spec is V2's.

## 5. Components

- **Kit.** PageHeader with Breadcrumbs, Pill (critical, warning, neutral, success, outline), Tabs, Card, Select, SegmentedControl, IconButton (small, outline), Button (secondary small; tertiary), TrendChart, Table (and its compact rows), Link, Confidence, Tooltip, Banner, `StaleBanner`, `PartialData`, `NotEnoughData`, EmptyState, ErrorState, LoadingState, Skeleton, VisuallyHidden, `ActionButton`, `Gate`, and `SectionBoundary` round each panel [components; 05 §10; 06 §8, §14].
- **Used from D8's proposal.** The TrendChart parts `projection` and `limit` (Capacity) and `marker` (What changed) [D8 §5]. No other new component.
- **Code home.** Feature `network` [06 §2.2]: `components/cell-header.tsx`, `cell-tabs.tsx`, `cell-overview.tsx`, `cell-kpi-card.tsx`, `cell-hour-profile.tsx`, `cell-issue-history.tsx`, `cell-neighbours.tsx`, `cell-findings.tsx`, `cell-changes.tsx`, `cell-capacity.tsx`; `services/cells-service.ts`, `cell-series-service.ts`, `cell-issues-service.ts`, `neighbours-service.ts` (each with `.mock.ts` and `.http.ts`) and D8's `forecasts-service.ts`, in the same feature; `store/cell-store.ts` keyed by `cellId`, with one store for each tab's data, loaded when its tab first opens [06 §6.3]; `hooks/use-cell.ts`, `use-cell-series.ts`, `use-cell-query.ts` (nuqs parsers). Copy in `network` [06 §12].

## 6. Data

Paths sit under `/v1/workspaces/{workspaceId}`; fixtures under `features/network/mocks/`. The default cell `cellNr04122` carries D4's values: NR_0412_2, site 0412, sector 2, n78, NR, in episode R-12; PSCell change success 51.5% on 17 Nov against 74.5%, range 71.8 to 77.2%, 63.8% on 16 Nov [board d4]. Values the export does not give come from faker on the fixed seed.

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Cell | `{ id, name }` | — | "NR_0412_2" in Inter [05 §4] | `GET /cells/{cellId}` → `id`, `name` [DID · Endpoints] | `cells.fixtures.ts` · `cellNr04122` |
| Technology | enum `NR`, `LTE`, `UMTS`, `GSM` | — | "NR" | `rat` [DID · Network and KPI facts] | `cellNr04122` |
| Band | string | — | "n78" | `band` | `cellNr04122` |
| Sector | string | — | "2" | `sector` (**inferred**: the site upload carries sectors [02 · P27], `net.cell` has no column) | `cellNr04122` |
| PCI | integer | — | tabular | `pci` | `cellNr04122` |
| Azimuth | integer 0 to 359, or null | degrees | "120°"; null: "—" with "No azimuth on record" | `azimuth_deg` | `cellNr04122` |
| Site | `{ code, lat, lon }`; coordinates may be null | degrees | "0412"; "24.7136, 46.6753", four places; null: "—" with "No coordinates on record" | `site` [DID; 02 · P27] | `cellNr04122` |
| Groups | `{ id, name, kind }[]`; kinds region, cluster, vendor, custom | — | "North cluster" [board inputs] | `groups` | `cellNr04122` |
| First and last seen | `YYYY-MM-DD` | — | "4 Sep 2026" | `first_seen`, `last_seen` | `cellNr04122` |
| State | enum `critical`, `major`, `minor`, `normal`, `no_data` | — | the header's pill | `state` (**inferred**: the worst severity of the cell's issues on `as_of_day`, as D6's map) | `cellNr04122` (critical) |
| Latest day | `YYYY-MM-DD` | — | "17 Nov 2026" | `as_of_day` | `cellNr04122` |
| Issues on the day | `{ id, kpi, value, baseline, severity }[]` | as the KPI | the Overview side card | `open_issues` [DID · Endpoints: "open issues"]; left out without `issues.read` (inferred) | `cellNr04122` |
| KPIs | `{ code, name, unit, better }[]` | — | the "KPI" options | `GET /kpis` [DID · Endpoints] | `kpis.fixtures.ts` · `kpisNr` (PSCell change success, SgNB addition success, Downlink throughput, RRC setup success, Call drop rate, Handover success, Availability: the export's names) |
| Daily series | `{ day, value or null, missing_reason, coverage { hours, of }, outage }[]` | the KPI's unit | the line; a null breaks it; table "21 of 24 hours" | `GET /cells/{cellId}/series?kpi=&period=` [DID · Endpoints] (parameters **inferred**) | `series.fixtures.ts` · `seriesPscell14d` |
| Normal band | `{ day, low, median, high }[]` | the KPI's unit | the band; the headline "vs 74.5% normal for this cell (range 71.8 to 77.2%)" | the same, `band` | `seriesPscell14d` |
| Baseline window | integer | days | legend "Normal for this cell, learned from {days} days" | the same, `baseline.window_days` (28 [DID]; Q4) | `seriesPscell14d` (28) |
| Episodes | `{ start, end or null, network_wide }[]` | — | shaded; legend "Episode" or "Network-wide episode" | the same, `episodes` | `seriesPscell14d` (R-12, 16 and 17 Nov) |
| Data grain | enum `hourly`, `daily` | — | wakes "By hour" | the same, `granularity` (as D8) | `seriesPscell14d` (hourly); `seriesDailyOnly` |
| Hour profile | `{ hour, value or null, median }[24]` | the KPI's unit | "By hour": the day's hours against the median for each local hour | the same, with `resolution=hour&day=` (**inferred** [DID · Rollups and baselines; 02 · DM2]) | `seriesPscellHours17Nov` |
| No normal yet | `{ days_available, days_needed }` or null | days | `NotEnoughData` | the same, `baseline_gap` (**inferred**) | `seriesNoBaseline` (9 of 28) |
| Issue history | `{ id, day, kpi, value, baseline, cause, confidence, cause_state, severity, state }[]` | as the KPI | rows, newest first; 50 a page | `GET /issues?cell_id={cellId}&sort=-day&limit=50&cursor=` (**inferred** filter on the named endpoint [04 §4]) | `cell-issues.fixtures.ts` · `historyNr04122` (17 Nov's issue first, then faker) |
| Verdict | `{ verdict: accepted, corrected or rejected; corrected_cause; by; at }` or null | — | the Verdict column (section 8) | the same, `cause_feedback` (**inferred**, from `ai.label` [04b]) | `historyNr04122` |
| Neighbours | `{ cell { id, name }, site, state, handover { value, baseline, attempts } or null }[]` | %, attempts | the Neighbours table | `GET /cells/{cellId}/neighbours?day=` (**inferred**: `net.neighbour` has no endpoint [04b]) | `neighbours.fixtures.ts` · `neighboursNr04122` (NR_0412_1, NR_0413_3, NR_0415_1, E6's ring, then faker) |
| Findings | `{ kind: neighbour_outage, failing_handover_pair or overshooting; cell; value; baseline; unit; day }[]` | as given | the Findings rows | the same, `findings` (**inferred**: the three findings of the neighbour analysis [PLAN · Functionality map; ARCH · Tool catalogue, `neighbour_check`]) | `neighboursNr04122` |
| Events | `{ at, kind, title, detail, source, cleared_at, ref }[]`; kinds `parameter_change`, `hardware_change`, `software_upgrade`, `alarm`, `registered_change`, `kpi_drop` | — | log rows and chart markers; times "17 Nov 2026 · 02:10" in the workspace zone | `GET /cells/{cellId}?from=&to=` → `changes`, `alarms` [DID · Endpoints] (window **inferred**); registered changes with `changes` [04 §4]; KPI drops from the issue history | `changes.fixtures.ts` · `eventsNr04122` (no registered change in the 7 days before 17 Nov [board d4]; alarms from faker) |
| Forecast | D8's row: `weeks_to_congestion`, `congestion_on`, `reason`, `kpi`, `now`, `limit`, `change_per_week`, `trend`, `projection`, `next_hour`, `granularity` | as D8 | as D8 [D8 §6, §8] | `GET /forecasts?cell_id={cellId}` (**inferred**: D8's read, filtered to the cell) | `forecasts.fixtures.ts` · `forecastsNr04122` (**proposed** values, as D8's) |
| Marks | `stale`, `partial` | — | the banners | `stale`, `partial` [06 §6.4] | `cellStale`; `seriesPartial` |
| Time zone, capabilities, flags | IANA zone; `Capability[]`; flags | — | the zone named in the log's head; tabs and links | `GET /v1/me` [0009 · /v1/me] | `lib/session/mocks/me.fixtures.ts` · `meFixtures.engineer` ("Asia/Riyadh"), `meFixtures.viewer`, `meFixtures.fieldEngineer` |

Scenarios [06 §7]: default `cellNr04122`; empty `historyEmpty` with `neighboursNone` and `eventsNone`; partial `seriesPartial`; slow; error (503); no permission (403). Named after their fixtures: `seriesNoBaseline`, `seriesDailyOnly`, `cellStale`, and D8's `forecastsNotEnoughHistory` and `forecastsDailyOnly`. An unknown cell answers 404.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Switch tab | A tab, or the arrow keys in the tab list | Sets `?tab=` (left out for Overview); the panel loads its data the first time | The tab's capability | none | The panel shows | The panel's error state |
| Switch the KPI (the inventory's "Switch KPI") | The "KPI" select | Sets `?kpi=`; the KPIs tab and What changed's chart reload | `kpis.read` | none | The chart changes; the live region says "Showing {kpi}, {period}" | The card's error state; the select keeps its value |
| Switch the period | "Period": "14 days", "28 days", "90 days" (**proposed**, Q1) | Sets `?period=` (left out for 14 days); the KPIs and What changed reload | `kpis.read` | none | As above | As above |
| Show as a table (the inventory's) | "View": "By day", "By hour", "Table" | Sets `?view=` (left out for "By day"). "Table" lists the daily series and, with hourly facts, the day's hours | `kpis.read` | none | The view changes, same data | "By hour" is disabled with "Needs hourly data" when the workspace sends daily data |
| Pick the day | "Previous day", the day, "Next day" in "By hour" [board inputs] | Sets `?day=` (left out for the latest day) | `kpis.read` | none | The hours redraw | "Next day" is disabled on the latest day |
| Open an issue (the inventory's) | A day or KPI link in Overview, Issues and causes, or a KPI drop in What changed | D4 `/issues/[issueId]` | `issues.read` | none | D4 opens | A8 or A9 in place |
| Open a neighbour | A neighbour's name | This page for that cell, on Overview | `cells.read` | none | The page changes | A8 for a cell not assigned to a Field engineer |
| Open a registered change | A registered change in the log | D10 `/changes/[changeId]` [06b · D10] | `changes.read` with `changes` | none | D10 opens | Hidden with the flag off; disabled with its reason without the capability |
| Open the capacity forecast | Tertiary "Open the capacity forecast" in the Capacity tab | D8 `/forecasts?cell=[cellId]` [D8 §3] | `forecasts.read` | none | D8 opens on this cell | Disabled with its reason |
| See what is missing | Tertiary in a not-enough-data form | E4 for the latest load [06b · E4] | `loads.read` | none | E4 opens | Disabled with its reason |
| Show more | Tertiary small "Show more" under the issues or the log | Loads the next 50 with the cursor | the tab's capability | none | Rows added; focus stays; "{count} more loaded" | An inline row "Couldn't load more." with "Retry" |
| Open sites and cells | Small secondary in the empty neighbour list | J9 [06b · J9] | `cells.read` with `sites_and_cells` | none | J9 opens | Hidden with the flag off |
| Retry | "Retry" in an error state | Loads that part again | the part's capability | none | The part appears | The error stays, with its reference |

A disabled action stays focusable (`aria-disabled`) and shows its reason from `required_roles` [06 §8; 0009 · C13]. The page writes nothing.

## 8. States

| State | When | Exact copy | Scenario |
| --- | --- | --- | --- |
| Default, header and tabs | the cell loaded | Crumbs "Network health › {cell}". Title "{cell}". Pill: "Critical", "Major" or "Minor" with their icons; "Within normal", success with a check; "No data", outline. Meta "Site {site} · sector {sector} · {band} · {technology} · {groups}". Tabs "Overview", "KPIs and baseline", "Issues and causes", "Neighbours and handover", "What changed", "Capacity" [INV · D5] | default |
| Overview | as above | "About this cell": "Site", "Sector", "Band", "Technology", "PCI", "Azimuth", "Coordinates", "Groups", "First seen", "Last seen". "Issues on {day}"; "Open all issues". None: "No issues on {day}" · "{cell} stayed within its normal range." | default |
| KPIs and baseline | as above | Title "{kpi} against its normal". Labels "KPI", "Period", "View", "Day". Headline "{value}" · "vs {median} normal for this cell (range {low} to {high})". Legend "{kpi}", "Normal for this cell, learned from {days} days", "Episode". Table headers "Day", "{kpi}", "Normal range", "Coverage"; hours "Hour", "{kpi}", "Usual for this hour" | default |
| Issues and causes | as above | Caption "Issues on {cell}, newest first". Headers "Day", "KPI", "Now vs normal", "Likely cause", "Verdict", "Severity", "Status". Verdicts "Accepted by {name}", "Changed to {cause} by {name}", "Rejected by {name}", "No verdict yet" | default |
| Neighbours and handover | as above | "Neighbours on {day}": "Neighbour", "Site", "State", "Handover success", "Attempts". "Findings": "Neighbour outage", "Failing handover pair", "Overshooting", each with its cell and "{value} vs {baseline}"; none: "No findings on {day}" | default |
| What changed | as above | Title "What changed on {cell}". Log "Time", "What", "Kind", "Source"; kinds "Parameter change", "Hardware change", "Software upgrade", "Alarm", "Registered change", "KPI drop"; an alarm "Cleared {time}" or "Still raised". "Times in {zone}" | default |
| Capacity | as above | D8's trend card copy [D8 §8], then "Open the capacity forecast". Next hour as D8: "Congested" critical, "Busy" warning, "Normal" a plain word (D8 · Q4) | default |
| Loading | first load | The crumbs stay; the title and meta in skeleton; the tab list stays; the panel's cards in skeleton in their layout (lines 12 and 24, a block 196 high for a chart, 48-high rows); `aria-busy="true"` | slow |
| Error, page | the cell read fails | In the panel: critical icon and "Couldn't load this cell" · the shared cause line and "Nothing was lost." (06 §9) · "Reference {traceId}" · small secondary "Retry" | error |
| Error, one part | a tab's read fails | That card: "Couldn't load the chart", "Couldn't load the issues", "Couldn't load the neighbours", "Couldn't load what changed" or "Couldn't load the forecast", the cause line and "Retry"; the other tabs keep working | a test fails one read |
| Rate limited | 429 | The error state with "Too many requests. Try again in {seconds} seconds."; Retry waits until then | error, with `problemFixtures.rateLimited` |
| Not found | 404: no such cell in this workspace | Page not found (A9) in place | an unknown ID |
| No permission | no `cells.read`, or 403 (a Field engineer's cell that is not assigned) | Access denied (A8) in place. A tab without its capability is hidden; a `?tab=` naming it falls back to Overview | no permission; `meFixtures.fieldEngineer` |
| Release off | `web_workspace` off | A9 in place | the toolbar's release MVP |
| Empty | no issue, no neighbour list, or nothing in the period | Issues: "No issues on this cell" · "CellScribe has not flagged {cell} since its data started on {firstSeen}." Neighbours: "No neighbour list for {cell}" · "Neighbour lists arrive with the sites and cells import." · small secondary "Open sites and cells". What changed: "Nothing changed in this period" · "No change, alarm or KPI drop on {cell} from {from} to {to}." · small secondary "Show 90 days" (hidden at 90 days) | empty |
| Not enough data | `baseline_gap` set | In the KPI card [05 §11]: outline pill "No normal yet" · "The files for {cell} cover {have} of the {needed} days needed to learn its normal, so CellScribe draws no band." · tertiary "See what is missing". Capacity: D8's form for `not_enough_history` | `seriesNoBaseline`; `forecastsNotEnoughHistory` |
| Daily data only | `granularity` daily | "By hour" disabled, its reason "Needs hourly data"; Capacity's next hour "—" with "Needs hourly data", as D8 | `seriesDailyOnly` |
| Partial data | `partial` set | In the KPI card, the data-health strip: "**Some days have no data for {kpi}.** {have} of {days} days loaded; the line breaks where data is missing." | partial |
| Missing value | a value is null | "—" with its reason ("/0 in the source", "Outage"), never 0 [05 §4.3] | default |
| Stale | `stale` set | `StaleBanner` under the tabs: "**Stale data.** Last file {date} · {time}, usual time {usual} ({zone}). Newer values may be missing." · tertiary "Open data sources" (J7, `sources.read`) | `cellStale` |

Waiting for approval, Offline, Validation and Success do not apply: the page holds no approval, form or write.

## 9. Overlays and emails

- No overlay of its own. O14 Session ending at the root; the frame's O1 to O4 (C1). O4's help: "Each tab shows one side of this cell. KPIs are drawn against the cell's own normal, learned from its recent days."
- No email links here: M5 opens D2 with a group [06b · Emails].
- Global search (V1) opens this page for a cell [02 · I7]; its spec is in the overlays group.
- **Live updates.** The cell's stores reload when the events store reports `issue.created` for this cell [07 §8] or a finished daily analysis, keeping the page on screen; the event names are fixed with the contract [06 §6.5].

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The columns that hold lists, tables, charts and grids take the room; side columns, forms, menus and dialogs keep their desktop width |
| Desktop, 1280 and up | A panel's main and side columns side by side (they need 956); the KPI card's controls on its head row |
| Laptop, 1024 to 1279 | The icon rail; padding 24 [02 · DS4]; at 1024 the side column wraps under the main; the controls wrap under the card title |
| Tablet, 768 to 1023 | The menu sheet; one column; the tab list scrolls sideways when it overflows, keeping the selected tab in view; tables scroll in their frames [05 §6.2]; targets 44 on coarse pointers [02 · DS5] |
| Phone, under 768 | Padding 16. The tab list scrolls sideways. The KPI select, Period, View and Day stack at full width. Charts keep their view box at full width. The `dl` takes one column. Rows become cards [board tables]: an issue "{day} · {kpi}" with the severity pill, "51.5% vs 74.5%", the cause with its confidence, the verdict in Mist; a neighbour its name and state pill, then "{handover} · {attempts}"; a log row "{time} · {kind}", then what changed |

## 11. Motion

- The page-change preset (fade, 8 px rise, `--dur-panel`) [06 §4]; reduced motion: fade. A tab change swaps its panel without motion; the tab's underline changes colour at `--dur-fast`.
- Charts: one line reveal on a chart's first render; data transitions when the KPI, period or day changes; both at `--dur-panel` [05 §8]. Reduced motion: drawn at once. Markers appear with their chart.
- The views swap without motion; rows from "Show more" appear without motion, no stagger [02 · P42]. Tooltips fade over `--dur-menu`. Skeletons pulse, still under reduced motion.

## 12. Accessibility

- `main` holds an `h1` with the cell's name; the breadcrumbs are a `nav` labelled "Breadcrumb". Card titles are `h2`.
- **Tabs.** Radix Tabs: a `tablist` named "Cell sections"; arrow keys, Home and End move between tabs; each panel is labelled by its tab. `?tab=` follows the selected tab.
- **Charts.** `role="img"` with a sentence from the data: "{kpi} on {cell}, {first} to {last}: {value} on {last}, normal {low} to {high}." What changed's chart adds "{count} changes and alarms marked". "Table" gives every point and every hour [06 §10].
- The controls are labelled "KPI", "Period", "View" and "Day"; a disabled "By hour" explains itself through `aria-describedby`.
- The state pill, severities, verdicts and the next-hour risk are words beside their marks. A missing value reads "No value: {reason}".
- One polite live region announces the KPI and period changes and "Show more"; a tab change moves focus into its panel's tab, so it is not announced again.
- `--focus-ring` on every control; AA in both themes, chart lines and markers at 3:1 [05 §13]; cards solid under reduced transparency or solid surfaces (P43).

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | With `web_workspace` off the route is A9 | "D5 is not found with the flag off" |
| 2 | Overview shows site, band, sector and group with the other attributes; a missing azimuth or coordinate is a dash with its reason | "D5 shows the cell's site, band, sector and group" |
| 3 | `?tab=` opens the named tab; a tab without its capability is hidden and its address falls back to Overview | "D5 opens the tab in the address and hides tabs the role cannot see" |
| 4 | The KPI tab draws the series against the normal band with the window named, and switches KPI, period and view through the address | Playwright: "D5 switches KPI and period" |
| 5 | "Table" lists the same points; "By hour" draws 24 hours against the hour medians and is disabled with its reason on daily data | "D5 shows the KPI as a table and by hour" |
| 6 | Without enough days the card says so with the outline pill and draws no band | "D5 draws no band when the normal is not learned" |
| 7 | The issue history lists the verdicts and opens D4 | "D5 lists past issues with engineers' verdicts" |
| 8 | Neighbours and findings show with states in words; an empty list offers J9 | "D5 shows neighbours and handover findings" |
| 9 | What changed lists the period's events with markers on the chart; a registered change opens D10 only with `changes` | "D5 lines up changes and alarms with the KPI" |
| 10 | Capacity shows D8's figures for the cell and opens D8 with `?cell=` | Playwright: "D5 opens the capacity forecast for the cell" |
| 11 | A Field engineer sees assigned cells only; another cell shows A8 | Playwright: "D5 shows access denied for a cell not assigned" |
| 12 | Error, empty, stale and partial states show their copy, one part failing while the rest works | "D5 shows its states" |
| 13 | Under 768 the tabs scroll and rows become cards | Playwright: "D5 stacks on a phone" |
| 14 | No serious or critical axe violation in both themes at 1440, 1024 and 390, on every tab | Playwright: "D5 passes accessibility checks in both themes" |

**Before the V1 build:**

- **Q1 · Periods.** No source gives them. Proposed: 14 days (D4's chart), 28 days (the baseline window [DID · Rollups and baselines]) and 90 days (D4's "lowest in 90 days" [board d4]). Options: accept, or other values. Recommendation: accept.
- **Q2 · The state pill.** The worst severity of the cell's issues on the latest analysed day, "Within normal" without one, "No data" when its data is missing, the same rule as D6's map (D6 · Q2). Recommendation: accept, so the cell reads the same on both pages.

**For a later step:**

- **Q3 · Weekday (N6, backlog B13).** This spec shows no weekday profile, as the database design's baseline has none. If N6 adds one, "By weekday" joins the View control.
- **Q4 · The baseline window.** The database design learns from 28 days; D4's board legend says "learned from 8 weeks" [board d4]. D5 reads the window from the API; D4's spec settles the board's text.
- **Q5 · Contract (step 2.5).** The series parameters; `sector` (no column holds it); `state`; the neighbours read and the data behind handover pairs and timing advance, which no table holds [04b · net]; the forecast filter, with D8 · Q6; the window on `GET /cells/{id}`; the verdict's shape.
- **Q7 · The anomaly section (V2).** Its place is the KPIs tab's foot, behind the flag D2 · Q7 proposes.

**Settled in the group review (main thread, 20 Nov 2026):**

- **Q6 · Query.** 06b lists `?view=` and `?day=`.

**Built in batch 3.8** (7 Dec 2026), on mock data behind its flag:

- Choices made while building and points still open: [notes](../reviews/3.8/notes.md); the endpoints: [contract](../reviews/3.8/contract.md).
- Decisions that wait for approval: P261 to P269 (02c §21).
