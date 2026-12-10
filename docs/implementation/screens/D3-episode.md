# D3 · Episode

Step 1C · 19 Nov 2026. Sources in brackets use the tags of 06, line 5. **Inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | D3 · Episode |
| Route | `/w/[workspaceId]/episodes/[episodeId]`, route group `(app)`, inside the app frame (C1) [06b · D3]. `episodeId` names a network-wide episode, an `analysis.episode_group` row [07b · 1; 02 · DM4] (**inferred**). Query: `?kpi=` for the chart's KPI and `?view=table` for its table view (**inferred**, as D5 and D8; Q5) |
| Release | V1, flag `web_workspace` [06b · Flags]. Flag off: Page not found (A9) [06 §8]. The hour on a start shows only with hourly facts, V1 [02 · DM2] |
| Label | confirmed [INV · D3]. The endpoints, the title, the per-KPI impact and the site count are **inferred**; "Add to report" is **decision** (Q1) |
| Can see it | `issues.read`: Workspace admin, Manager, Reviewer, Engineer and Viewer [07b · 4] |
| Can act on it | Switch the KPI and the view, show more cells: `issues.read`. Open a cell (D5): `cells.read`, Readers and Field engineer [07b · 4]. Add to report: Q1. Open the latest results (E6): `analyses.read`. The web never compares roles [0009 · C13] |

## 2. Reference

Not designed. It follows "Detail and evidence · D4 Issue analysis" [patterns · D4]: the header with breadcrumbs and a severity pill, a main column (600) and a side column (340), and the "What happened" card with its headline, its 640 × 196 trend chart and its legend [board d4-issue-analysis]; screenshots `reference/screenshots/d4-issue-analysis--midnight.png` and `--daylight.png`.

- E6's episode card gives the content: the title with its severity pill, "When", "Where" and "KPIs", and "Likely shared cause" with its confidence [patterns · E6; board e6-analysis-results]. The Cards board's highlight card gives "PSCell change success fell across 214 cells" and "Likely shared cause: transport" [board cards].
- The cells table follows E6's issues table, in a frame with a head row and a footer; rows become cards on phones [board tables]. The "Chart" and "Table" switch is D8's [D8 §4].

## 3. Purpose, entry points and exits

Show a network-wide drop as one episode: when it started and ended, the cells and KPIs it touched, and the cause they likely share, so the drop is handled once and not cell by cell [INV · D3; PLAN · Functionality map, Impact-ranked worklist].

- The fold is computed by code: an episode group gathers the cell episodes of one drop (`analysis.episode.group_id`) with its start, end, cell count, impact and cause [07b · 1, 2]. D3 shows no model-written text [ARCH · Key decisions 10].
- **Entry points.** D2's episode rows [06b · D3]; E6's episode cards, "Open episode" [board e6-analysis-results; 06b · D3]; a shared address.
- **Exits.** D5 for a cell [06b · D5]; the crumb "Worklist" to D2; E6 of a later run when this one was superseded; O10 if Q1 chooses (a).
- **Frame.** Current rail area: Worklist (inferred: its entries are D2 and E6, and 06 §2.2 places it in `worklist`).

## 4. Layout

Inside C1; main as the shell gives it, 20 at the top under breadcrumbs, regions 20 apart [patterns · shell; 05 §6.1].

1. **Page header with breadcrumbs** [patterns · Page header]: crumbs "Worklist › {title}", 8 below them the title row with the severity pill, then a Mist meta line, 6 below; at the end the secondary "Add to report" (Q1).
2. **Banners**, full width, 12 apart, only when they apply: superseded, stale, partial data (section 8).
3. **Body**: a row that wraps, gap 16, aligned to the top [patterns · D4].
   - **Main column**, `flex: 2 1 600px`, a stack, gap 16:
     - **What happened** card, padding 18 × 20, gap 14: the head row (card title; at the end the "KPI" select when the episode has more than one KPI, then the "Chart" and "Table" switch); the headline as D4's (the latest value across the episode's cells in `text-figure-xl`, then "vs {normal} normal for these cells (range {low} to {high})"); the TrendChart over the 14 days to the episode's last day, or to the latest analysed day while it lasts; the legend under it.
     - **Cells affected**, a table in a card frame: the head row (title and a Mist hint), columns Cell, Site, KPI, Now vs normal, Impact and Severity, ranked by impact; the footer with "Showing {shown} of {total} cells" and "Show more".
   - **Side column**, `aside`, `flex: 1 1 340px`, a stack, gap 16:
     - **Episode** card, padding 18 × 20: a `dl` as E6's card, "When", "Where", "KPIs", "Groups", "Impact".
     - **Likely shared cause** card: the cause in 600, then the wide Confidence (`w-conf-bar-lg`, as D4's cause meters); or the not-enough-data form.

Chart parts [05 §3.4]: the KPI line and area across the episode's cells (`s-line`, `s-area`), the normal band (`s-band`), the episode shaded (`s-episode`) with its label, axis labels in `text-axis`.

## 5. Components

- **Kit.** PageHeader with Breadcrumbs, Pill (critical, warning, neutral, outline), Button (secondary; tertiary small), Card, Select, SegmentedControl, TrendChart, Table, Link, Confidence (wide), Tooltip, Banner (warning), `StaleBanner`, `PartialData`, `NotEnoughData`, ErrorState, LoadingState, Skeleton, VisuallyHidden, `ActionButton`, `Gate`, and `SectionBoundary` round each card [components; 05 §10; 06 §8, §14]. No new component.
- **Code home.** Feature `worklist` [06 §2.2]: `components/episode-header.tsx`, `episode-trend-card.tsx`, `episode-cells-table.tsx`, `episode-cell-card.tsx` (phones), `episode-facts-card.tsx`, `shared-cause-card.tsx`; `services/episodes-service.ts` (`.mock.ts`, `.http.ts`); `store/episode-store.ts` keyed by `episodeId` in the workspace's store registry [06 §6.3]; `hooks/use-episode.ts`, `use-episode-series.ts`, `use-episode-cells.ts`. Copy in `worklist` [06 §12].

## 6. Data

Three reads, all **inferred**: no endpoint reads episodes [01 · 5.2]. Paths sit under `/v1/workspaces/{workspaceId}`:

- the episode, `GET /episodes/{episodeId}`;
- its chart, `GET /episodes/{episodeId}/series?kpi=`;
- its cells, `GET /issues?episode_id={episodeId}&limit=50&cursor=`, a filter on the named endpoint [04 §4].

Fixtures live in `features/worklist/mocks/episodes.fixtures.ts`. The default `episodeRingR12` is E6's first card: "Transport drop · ring R-12", Critical, since 16 Nov 2026 at 01:00 and still open, 23 cells on 8 sites, KPIs PSCell change success, SgNB addition success and Downlink throughput, Transport at High · 82% [board e6-analysis-results]. `episode214` is the Tables board's row and the Cards board's highlight: "PSCell change success fell across 214 cells", Critical, 3 days to 17 Nov 2026, 51.5% against 74.5%, 18,400 attempts, Transport at High · 82% [board tables; board cards].

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Title | string | — | the `h1`, "Transport drop · ring R-12" | `title` (**inferred**: the name E6's card shows) | `episodeRingR12` |
| Severity | enum `critical`, `major`, `minor` | — | pill with its icon and word [02 · S11] | `severity` | `episodeRingR12` |
| Start, end | `YYYY-MM-DD`; `ended_on` null while it lasts | — | "16 Nov 2026 to 17 Nov 2026 · 2 days"; while open "Since 16 Nov 2026 · still open" | `started_on`, `ended_on` [07b · 1] | `episodeRingR12`; `episode214` (from 15 Nov) |
| Start hour | RFC 3339, UTC, or null | — | with hourly facts: "Since 16 Nov 2026 · 01:00 · still open" [board e6], in the workspace zone | `started_at` (**inferred** [02 · DM2]) | `episodeRingR12` |
| Cells, sites | integers | cells, sites | "23 cells on 8 sites" [board e6] | `cell_count` [07b · 1]; `site_count` (**inferred**) | `episodeRingR12` |
| KPIs | `{ code, name, unit, cell_count }[]` | cells | "PSCell change success · 12 cells", one line each; the meta line counts them | `kpis[]` (**inferred**) | `episodeRingR12` (three KPIs) |
| Groups | `{ id, name, kind }[]` | — | "North cluster" | `groups[]` (**inferred**) | `episodeRingR12` |
| Impact | `{ kpi_code, count, unit }[]` | attempts, users | one line per KPI, "18,400 attempts on PSCell change success"; never summed across units [02 · N14] | `impact[]` (**inferred**; the group's `impact` score ranks it [07b · 1]) | `episode214` |
| Shared cause | `{ code, label }`; `confidence { level, percent }`; `cause_state` `named` or `not_enough_data` | % | "Transport" · "High · 82%" [02 · I9] | `cause` (`cause_code` [07b · 1]), `confidence`, `cause_state` (**inferred**) | `episodeRingR12`; `episodeNoSharedCause` |
| Run | `{ id, day }` | — | not shown; the source of "superseded" | `run` | `episodeRingR12` |
| Superseded by | uuid or null | — | the superseded banner | `superseded_by_run_id` (**inferred**: a re-run supersedes a run's issues [DID · Rules the model enforces]) | `episodeSuperseded` |
| Marks | `stale`, `partial` | — | the banners | `stale`, `partial` [06 §6.4] | `episodeStale`; `episodePartial` |
| Series | points `{ day, value or null, coverage }`; `band { low, high }`; `episode { start, end }` | the KPI's unit | the chart, the headline and the table view | the series read; the value across the cells follows the KPI's rule, as ratio of sums [04 §7] | `episodeRingR12Series` (steady 12 days, falling on 16 and 17 Nov, as E6's card) |
| Cells | `{ issue_id, cell { id, name, site }, kpi, value, baseline, missing_reason, impact_count, severity }[]` | as the KPI | rows, ranked by impact; "51.5% vs 74.5%"; a dash with its reason when missing | the cells read | `features/worklist/mocks/issues.fixtures.ts` · `ringR12Members`: E6's four rows first (NR_0412_2 PSCell change success 51.5% vs 74.5%, 4,812 failed; NR_0415_1 Downlink throughput 22 Mbps vs 58, 4,130 users; NR_0412_1 PSCell change success 58.2% vs 75.1%, 3,940 failed; NR_0413_3 SgNB addition success 88.4% vs 97.6%, 2,615 failed) [board e6], then 19 from faker on the fixed seed; `episode214Members` (214 from faker) |
| Paging | `total`, `next_cursor` | cells | "Showing {shown} of {total} cells"; 50 a page [DID · Conventions] | the cells read | `episode214Members` |
| Time zone | IANA zone | — | the start hour; the stale banner | `GET /v1/me` → `workspaces[].time_zone` [0009 · /v1/me] | `lib/session/mocks/me.fixtures.ts` · `meFixtures.engineer` ("Asia/Riyadh") |

Scenarios [06 §7]: default `episodeRingR12`; partial `episodePartial`; slow; error (503); no permission (403). Empty does not apply: an episode always has cells, so the empty scenario serves the default. Named after their fixtures: `episode214`, `episodeNoSharedCause`, `episodeSuperseded`, `episodeStale`. An unknown ID answers 404.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Switch the KPI | The "KPI" select | Sets `?kpi=` (left out for the first KPI); the chart and headline reload | `issues.read` | none | The chart changes; the live region says "Showing {kpi}" | The card's error state; the select keeps its value |
| Switch the view (the chart's table view) | "Chart" or "Table" | Sets `?view=table`, or drops it | `issues.read` | none | The table replaces the chart, same points | — |
| Open a cell (the inventory's "Open a cell") | A row's cell name | D5 `/cells/[cellId]` [06b · D5] | `cells.read` | none | D5 opens | Without `cells.read` the name is plain text, with the reason from `required_roles` in a tooltip (inferred: a link cannot be disabled) |
| Show more cells | Tertiary small "Show more" in the footer | Loads the next 50 with the cursor | `issues.read` | none | Rows added below; focus stays; "{count} more cells loaded" | An inline row "Couldn't load more cells." with "Retry" |
| Add to report (**decision**, Q1) | Secondary "Add to report" | With Q1 (a): opens O10 with the episode's days, cells and KPIs filled in | With Q1 (a): `reports.create`, Engineer and Manager [07b · 4] | none | O10's own | O10's own |
| Open the latest results | Tertiary "Open the latest results" in the superseded banner | E6 of `superseded_by_run_id` [06b · E6] | `analyses.read` | none | E6 opens | Disabled with its reason [06 §8] |
| See what is missing | Tertiary in the shared-cause card's not-enough-data form | E4 for the run's load [06b · E4] | `loads.read` | none | E4 opens | Disabled with its reason |
| Open data health | Tertiary in the data-health strip | E4 for `partial.load_id` | `loads.read` | none | E4 opens | Disabled with its reason |
| Retry | "Retry" in an error state | Loads that part again | `issues.read` | none | The part appears | The error stays, with its reference |

A disabled action stays focusable (`aria-disabled`) and shows its reason on hover and focus [06 §8; 0009 · C13].

## 8. States

| State | When | Exact copy | Scenario |
| --- | --- | --- | --- |
| Default | the episode loaded | Crumbs "Worklist › {title}". Title "{title}" with the severity pill. Meta "{when} · {cells} cells on {sites} sites · {kpiCount, plural, one {1 KPI} other {# KPIs}}". Button "Add to report". "What happened"; select label "KPI"; switch "Chart", "Table"; headline "{value}" · "vs {normal} normal for these cells (range {low} to {high})"; legend "{kpi} across these cells", "Normal for these cells", "Network-wide episode". "Cells affected" · "Ranked by impact on {day}"; headers "Cell", "Site", "KPI", "Now vs normal", "Impact", "Severity"; footer "Showing {shown} of {total} cells", "Show more". Card "Episode": "When", "Where", "KPIs", "Groups", "Impact". Card "Likely shared cause": "{cause}" · "{level} · {percent}%". Table view headers "Day", "{kpi}", "Normal range", "Coverage" | default |
| Loading | first load | The crumbs stay; the title and meta in skeleton (a 28 bar, a 20 line); the chart card as a block 196 high; six table rows 48 high; the side cards' lines; `aria-busy="true"` | slow |
| Error | the episode read fails | In main: critical icon and "Couldn't load the episode" · the shared cause line and "Nothing was lost." (06 §9), such as "The request timed out. Nothing was lost." · "Reference {traceId}" · small secondary "Retry" | error |
| Error, one part | the series or the cells fail and the episode loads | In that card: "Couldn't load the chart" or "Couldn't load the cells", the cause line, "Retry"; the rest keeps working | a test fails one read |
| Rate limited | 429 | The error state with "Too many requests. Try again in {seconds} seconds."; Retry waits until then | error, with `problemFixtures.rateLimited` |
| Not found | 404 on the episode | Page not found (A9) in place [06 §6.2] | an unknown ID |
| No permission | no `issues.read`, or 403 | Access denied (A8) in place | no permission |
| Release off | `web_workspace` off | A9 in place | the toolbar's release MVP |
| Not enough data | `cause_state` is `not_enough_data` | The shared-cause card's form [05 §11]: outline pill "No likely shared cause" · "The data cannot support a cause these cells share, so CellScribe does not guess." · tertiary "See what is missing" | `episodeNoSharedCause` |
| Missing value | a cell's value is null | "—" with its reason in Mist, as D2; the chart's line breaks; the table view "—" with the reason | default |
| Partial data | `partial` set | The data-health strip: "**Some data is missing for {day}.** Alarm data · Missing. 3 of 4 files loaded; this episode may change." · tertiary "Open data health" | partial |
| Stale | `stale` set while the episode lasts | `StaleBanner`: "**Stale data.** Last file {date} · {time}, usual time {usual} ({zone}). The episode may have moved on since." | `episodeStale` |
| Superseded | `superseded_by_run_id` set | Warning banner: "**A later run replaced this one.** Late data re-ran {day}, so these are the earlier results." · tertiary "Open the latest results" | `episodeSuperseded` |
| Success | Q1 (a) | O10's own feedback | — |

Empty, Waiting for approval, Offline and Validation do not apply: an episode always has cells, and the page holds no approval or form.

## 9. Overlays and emails

- **O10 New report**, only if Q1 chooses (a). Opened by "Add to report". Passed: the episode's days (start to end, or to the latest analysed day while it lasts), its cell IDs and its KPI codes. On close focus returns to the button. O10 belongs to `reports`, so where its service and store sit for a `worklist` page is 06 Q20.
- O14 Session ending at the root; the frame's O1 to O4 (C1). O4's help: "An episode is one network-wide drop: the cells and KPIs it touched, when, and the cause they likely share."
- **Emails.** D3 sends none. The daily reply's subject counts the network-wide episodes and its body links the worklist, not this page [PLAN · Reply format].
- **Live updates.** The episode store reloads when the events store reports a finished daily analysis for the episode's workspace, keeping the page on screen; the event name is fixed with the contract [06 §6.5].

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The columns that hold lists, tables, charts and grids take the room; side columns, forms, menus and dialogs keep their desktop width |
| Desktop, 1280 and up | The main and side columns side by side (they need 956) |
| Laptop, 1024 to 1279 | The icon rail; padding 24 [02 · DS4]; at 1024 the side column wraps under the main at full width; the chart scales with its card |
| Tablet, 768 to 1023 | The menu sheet; one column; the cells table scrolls inside its frame [05 §6.2]; targets 44 on coarse pointers [02 · DS5] |
| Phone, under 768 | Padding 16. "Add to report" full width under the meta line. The KPI select and the switch stack. The chart keeps its view box at full width. Rows become cards [board tables]: the cell name (a link) in 600 with the severity pill; the KPI and "51.5% vs 74.5%"; a Mist line "Site {site} · {impact}". The `dl` takes one column |

## 11. Motion

- The page-change preset (fade, 8 px rise, `--dur-panel`) [06 §4]; reduced motion: fade.
- The chart: one line reveal on its first render; a data transition when the KPI changes; both at `--dur-panel` [05 §8]. Reduced motion: drawn at once.
- The chart and the table swap without motion; new rows from "Show more" appear without motion, no stagger [02 · P42]. Tooltips fade over `--dur-menu`. Skeletons pulse, still under reduced motion.

## 12. Accessibility

- `main` holds an `h1` with the title; the breadcrumbs are a `nav` labelled "Breadcrumb" with `aria-current="page"` on the last crumb. Card titles are `h2`.
- The chart is `role="img"` with a sentence built from the data: "{kpi} across {cells} cells, {first} to {last}. Normal {low} to {high}. {value} on {last}." The "Table" view gives every point [06 §10].
- The facts are a `dl`. The table has a caption, "Cells affected by {title}", and `th` with `scope="col"`; each cell link is named by its cell. A missing value reads "No value: {reason}".
- Severity and confidence are words beside their marks; the shared cause reads "{cause}, {level} confidence, {percent} percent".
- One polite live region for the KPI switch and "Show more". Keyboard order: the crumbs, "Add to report", the KPI select, the switch, the cells' links, "Show more", then the side cards.
- `--focus-ring` on every control; AA in both themes, the chart's line at 3:1 [05 §13]; cards solid under reduced transparency or solid surfaces (P43).

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | With `web_workspace` off the route is A9 | "D3 is not found with the flag off" |
| 2 | The header shows the title, severity, when, cells on sites and the KPI count; the crumbs lead to D2 | "D3 shows the episode's start, end, cells and KPIs" |
| 3 | An open episode reads "Since {day} · still open"; with hourly facts the hour joins it, in the workspace zone | "D3 shows an open episode's start in the workspace time zone" |
| 4 | The shared cause shows its word and percentage, or the outline pill and its line when the data cannot support one | "D3 shows the likely shared cause or says there is not enough data" |
| 5 | The KPI select sets `?kpi=` and redraws; the table view lists the same points | "D3 switches the chart's KPI and shows it as a table" |
| 6 | Each cell row opens D5; without `cells.read` the name is text with the reason | Playwright: "D3 opens a cell from the episode" |
| 7 | Impact is given per KPI with its unit, never summed across units | "D3 never adds impacts in different units" |
| 8 | "Show more" adds 50 rows and keeps focus | "D3 loads more cells" |
| 9 | Superseded, stale, partial, error and not-found states show their copy | "D3 shows its states" |
| 10 | Under 768 rows become cards and the columns stack | Playwright: "D3 stacks on a phone" |
| 11 | No serious or critical axe violation in both themes at 1440, 1024 and 390 | Playwright: "D3 passes accessibility checks in both themes" |

**Before the V1 build:**

- **Q1 · "Add to report".** Named in the inventory [INV · D3]; no source says what it does. The same question as D2 · Q2, answered once for both. Options: (a) open O10 New report with the episode's days, cells and KPIs filled in (`reports.create`); (b) add the episode to the next daily report (new data and an endpoint); (c) leave it out until a source defines it. Recommendation: (a): O10 already exists and needs no new data.

**For a later step:**

- **Q2 · Contract (step 2.5).** The three reads; where the title comes from and its form; the per-KPI impact; the site count; how a read reports a superseded run.
- **Q3 · The start hour.** It needs hourly facts (V1, DM2); a workspace that sends daily files shows days only.
- **Q4 · Rail area.** Worklist (inferred), to settle with D7 · Q5 and D8 · Q5 in the group review.
- **Q6 · The issue itself.** The cell rows open D5, as the inventory says; 06b gives D4 no entry from D3. If engineers need the member issue, a link to D4 per row is added with D4's spec.

**Settled in the group review (main thread, 20 Nov 2026):**

- **Q5 · Query.** 06b lists `?kpi=` and `?view=`.

**Built in batch 3.8** (7 Dec 2026), on mock data behind its flag:

- Choices made while building and points still open: [notes](../reviews/3.8/notes.md); the endpoints: [contract](../reviews/3.8/contract.md).
- Decisions that wait for approval: P261 to P269 (02c §21).
