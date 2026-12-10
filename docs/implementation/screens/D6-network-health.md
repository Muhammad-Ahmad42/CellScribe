# D6 · Network health

Step 1C · 19 Nov 2026. Sources in brackets use the tags of 06, line 5. **Inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | D6 · Network health |
| Route | `/w/[workspaceId]/network-health`, route group `(app)`, inside the app frame (C1) [06b · D6]. Query: `?view=` heatmap or map, and `?group=` [06b · D6]; `table` as a third view (**inferred**, Q6); O15's `?band=`, `?severity=`, `?kpi=`, `?cause=`, `?period=`; O16's `?issue=` [06b · Overlays] |
| Release | V1, flag `web_workspace` [06b · Flags]. Flag off: the rail item is hidden and the route is Page not found (A9) [06 §8] |
| Label | confirmed [INV · D6]. The heatmap's two levels, what a level means, the map's state rule and both reads are **inferred**; the map component, the missing square and their geometry are **proposed** (Q1 to Q3) |
| Can see it | `cells.read`: Workspace admin, Manager, Reviewer, Engineer and Viewer; a Field engineer sees assigned cells only [07b · 4] |
| Can act on it | Switch the view, pick a group, show more, pan and zoom: `cells.read`. Open a cell (D5): `cells.read`. O15 and O16: `issues.read` [06b · Overlays]. Open the capacity forecast (D8): `forecasts.read`. The web never compares roles [0009 · C13] |

## 2. Reference

Not designed.

- **Heatmap.** D1's "Network health" card [patterns · D1; board d1-home]: "Cells below their own normal, by group and day"; a 72 label column and one column per day, 14 days, gap 3; squares 18 high, radius 4, in four strengths (`hm0` to `hm3`); a critical day ringed (`hmc`); the first and last dates under the grid; the legend "Normal", "Far below normal", "Critical day"; the whole as `role="img"` with a sentence. It is the approved Heatmap (P14) [05 §10.1]. Screenshots `reference/screenshots/d1-home--midnight.png` and `--daylight.png`.
- **Page.** The plain header of D1 and E7 [patterns · Page header]; the Inputs board's "Group" select ("All groups", "North cluster"), as D8 uses it, and its segmented "View" control [board inputs]; filter chips and "Add filter" as the Tables board [board tables].
- **Map and list.** No board draws a map. The body follows D4's main (600) and side (340) columns [patterns · D4]; the map follows the database design's map panel, "MapLibre, with cells drawn as sectors and buttons for zoom and pan" [DID · Components], as a proposal (section 5).

## 3. Purpose, entry points and exits

Show where the network sits against its own normal: a heatmap of groups by day, then of one group's cells, each against its own normal, and a map of sites and sectors coloured by state, with a list beside it [INV · D6; PLAN · Functionality map, Web workspace; DID · Key screens].

- **Entry points.** The rail's Network health item [06b · Rail areas]; "Open map" on Home's Network health card in V1, with `?view=map` [board d1-home]; the crumb "Network health" on D5 and D8; a shared address.
- **Exits.** D5 from a cell row, a sector or the list; O16 from a cell's issue in the list; O15 over the page; D8 with `?group=` [D8 §3]; E4, J7 and J9 from the banners and empty states.
- **Frame.** Current rail area: Network health [06b · Rail areas].

## 4. Layout

Inside C1; main as the shell gives it: at most 1180 wide, padding 24 × 28 × 40, regions 20 apart [patterns · shell; 05 §6.1].

1. **Page header, plain** [patterns · Page header]: the title and a Mist line; at the end the tertiary "Open the capacity forecast" with its chevron.
2. **Controls**: a row that wraps, gap 8: the "Group" select (`?group=`; "All groups" first) [board inputs]; the "View" SegmentedControl "Heatmap", "Table", "Map" (`?view=`); the O15 chips and "Add filter" [board tables].
3. **Banners**, full width, 12 apart, only when they apply: stale, partial data.
4. **Heatmap view**: one card, full width, padding 14 × 18 × 16 and gap 12, as D1's card:
   - the head: the title and its Mist line; with a group, the tertiary small "Show all groups" at the end;
   - the grid: the label column (`--spacing-heatmap-label`) and one column per day, rows 3 apart [05b · 2]. Without a group a row is a group, its name a button; with a group a row is a cell, its name a link to D5. Names truncate with a tooltip;
   - the date axis, the first and last day in `text-heatmap-axis`; the legend; for cells, a footer with "Showing {shown} of {total} cells" and "Show more".
5. **Table view**: the same card holding a table: the row's name as a row header, then one column per day; it scrolls sideways in its frame with the first column pinned (D2's proposal).
6. **Map view**: a row that wraps, gap 16, aligned to the top [patterns · D4]:
   - **Map card**, `flex: 2 1 600px`, no padding, `overflow-hidden`: a head row (padding 14 × 18) with the legend and a Mist "States on {day}"; then the map at the proposed height, its zoom, pan and "Fit to sites" buttons stacked at the inline end, the attribution at its foot.
   - **Sites**, `aside`, `flex: 1 1 340px`, padding 18 × 20: the title and a Mist count; one row per site, worst first (a disclosure button: the site code in 500, its state pill, "{cells} cells"); an open site lists its cells (the name as a link to D5, the band, the state pill, and "Preview issue" when the cell has an issue); a footer "Show more".

## 5. Components

- **Kit.** PageHeader, Select, SegmentedControl, Chip, Button (tertiary; tertiary small; secondary small), Card, Heatmap (P14), Table, Pill (critical, warning, neutral, success, outline), IconButton, Link, Tooltip, Banner (info, compact), `StaleBanner`, `PartialData`, `NotEnoughData`, EmptyState, ErrorState, LoadingState, Skeleton, VisuallyHidden, `ActionButton`, `Gate`, `SectionBoundary` [components; 05 §10, §10.1; 06 §8, §14]. D2's proposed pinned start columns serve the table view.
- **Proposed: Heatmap `missing` square.** Purpose: a day with no level (no data, an outage, or no normal yet) must never read as Normal [05 §4.3]. Form: no fill and the outline pill's ring (`shadow-pill-outline`); the legend adds "No data". Extends the Colour board's data on charts, as the Heatmap does. No new token value.
- **Proposed: Heatmap row actions.** Purpose: let a row's label pick a group or open a cell. Form: the label as a button or a link, in the label column, truncating with a tooltip; each row's squares one `role="img"` with its own sentence (section 12). Extends the same board.
- **Proposed: `MapPanel`** (`components/data-viz`, since D6 and K14 both use it [06 §10; MP 6.4]):
  - Purpose: MapLibre GL on self-hosted tiles, with the OpenStreetMap attribution [06 §10].
  - Form: sites as markers carrying the icon of their worst state; cells as sectors at their azimuth, or a circle round the site when there is none, filled with the state's soft colour and stroked in its colour; a selected site ringed in `primary`; zoom in, zoom out, pan north, south, west and east, and "Fit to sites" as kit IconButtons [DID · Components; Accessibility].
  - Variants: `sites` (D6); K14's form is its own spec's. Extends the Colour board's status colours and the Cards board's panel. Loaded only with the map view [06 §16].
  - Geometry (the sector's angle and length, the marker's size) sits in the chart TypeScript object [05b §7.6] and the map's heights in 05b, all **proposed** (Q3).
- **Code home.** Feature `network` [06 §2.2]: `components/network-health-controls.tsx`, `group-heatmap.tsx`, `heatmap-table.tsx`, `network-map-card.tsx`, `site-list.tsx`, `site-row.tsx`; `services/network-health-service.ts` (`.mock.ts`, `.http.ts`) for the heatmap and the sites; D8's groups reader (D8 · Q7); `store/network-health-store.ts` in the workspace's store registry [06 §6.3]; `hooks/use-network-health.ts`, `use-network-health-query.ts` (nuqs parsers). Copy in `network` [06 §12].

## 6. Data

Two reads, both **inferred**; paths sit under `/v1/workspaces/{workspaceId}`. 04 §4 maps D6 to `GET /groups/{id}/series` and `POST /kpi-queries`, which give KPI series, not these levels or states (Q6).

- `GET /network-health/heatmap?to=&days=14&group=&band=&severity=&kpi=&cause=&limit=50&cursor=`
- `GET /network-health/sites?day=&group=&band=&severity=&kpi=&cause=&limit=50&cursor=`

Fixtures live in `features/network/mocks/`.

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Days | `YYYY-MM-DD[]`, oldest first, cut in the workspace zone | — | the axis's first and last, "4 Nov", "17 Nov" [board d1-home]; each day in the table's headers | `days` | `heatmap.fixtures.ts` · `heatmapGroups14d` (4 to 17 Nov 2026) |
| Rows | `{ kind: group or cell; id; name; cell_count }[]` | cells | "North"; "NR_0412_2" | `rows[]` | `heatmapGroups14d` (D1's six: North, South, Central, Coastal, Industrial, Airport); `heatmapNorthCells` (NR_0412_2 first, then faker) |
| Level | integer 0 to 3, or null | — | `hm0` to `hm3`; null: the missing square. Words: "Normal", "Slightly below normal", "Below normal", "Far below normal" (1 and 2 **proposed**, Q3) | `rows[].squares[].level` (**inferred**: how far the row fell below its own normal that day; the cut-offs are the API's) | `heatmapGroups14d` (D1's levels, square for square) |
| Critical day | boolean | — | the ring; "critical day" in words | `squares[].critical` (**inferred**: a critical issue that day) | `heatmapGroups14d` (D1's rings) |
| Missing reason | enum `no_data`, `outage`, `no_normal_yet` | — | "No data", "Outage", "No normal yet: {have} of {needed} days" | `squares[].missing_reason`, `.normal_days` (**inferred**) | `heatmapNoBaseline` |
| Cells below | integers `below`, `total` | cells | a group's square, in its tooltip and the table: "12 of 140 cells below normal" | `squares[].below`, `.total` (**inferred**) | `heatmapGroups14d` |
| Worst KPI | `{ kpi { code, name, unit }, value, baseline }` | the KPI's unit | a cell's square: "PSCell change success 51.5% vs 74.5%"; with `?kpi=`, that KPI | `squares[].worst` (**inferred** [DID · Key screens: "coloured by their worst KPI"]) | `heatmapNorthCells` |
| Paging | `total`, `next_cursor` | rows | "Showing {shown} of {total} cells"; 50 a page [DID · Conventions] | `total`, `next_cursor` | `heatmapNorthCells` |
| Day | `YYYY-MM-DD` | — | "to 17 Nov 2026" in the line; the latest analysed day by default | `to` | `heatmapGroups14d` |
| Groups | `{ id, name, kind }[]` | — | the "Group" options after "All groups" | `GET /groups` (**inferred**, as D8 [D8 §6]) | `groups.fixtures.ts` · `groupsNorth` (D8's; Q9) |
| Sites | `{ id, code, lat, lon, state, cell_count, cells[] }[]`, worst first; coordinates may be null | degrees | a marker; a list row "0412" | the sites read → `data[]` [DID · Network and KPI facts] | `sites.fixtures.ts` · `sitesNorth` (site 0412 with NR_0412_1, NR_0412_2 and NR_0412_3; coordinates from faker round a fixed point; three sites without) |
| Cells | `{ id, name, band, azimuth_deg or null, state, top_issue_id or null }` | degrees | a sector; a list row | `data[].cells[]` | `sitesNorth` |
| State | enum `critical`, `major`, `minor`, `normal`, `no_data` | — | "Critical", "Major", "Minor" pills; "Within normal", success with a check; "No data", outline | `state` (**inferred**: the worst severity of a cell's issues on the day, and of its cells for a site [DID · Key screens]; Q2) | `sitesNorth` |
| Without coordinates | integer | sites | the list's banner | `without_coordinates` (**inferred**) | `sitesNorth` (3) |
| Tiles | vector tiles and one style per theme | — | the base map; "© OpenStreetMap contributors" | the self-hosted tile service (**inferred** [06 §10]; Q5) | a local style with no tiles in tests (inferred) |
| Marks | `stale`, `partial` | — | the banners | `stale`, `partial` [06 §6.4] | `heatmapStale`; `heatmapPartial` |
| Time zone, capabilities | IANA zone; `Capability[]` | — | "Days in {zone}"; links and overlays | `GET /v1/me` [0009 · /v1/me] | `lib/session/mocks/me.fixtures.ts` · `meFixtures.engineer` ("Asia/Riyadh"), `meFixtures.viewer`, `meFixtures.fieldEngineer` |

Scenarios [06 §7]: default `heatmapGroups14d` and `sitesNorth`; empty `heatmapEmpty` and `sitesEmpty`; partial `heatmapPartial`; slow; error (503); no permission (403). Named after their fixtures: `heatmapNorthCells` (with `?group=`), `heatmapNoBaseline`, `heatmapStale`. The map's tile failure and a browser with no WebGL are reached through test doubles (inferred).

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Pick a group (the inventory's) | The "Group" select, or a group row's name | Sets `?group=`; the rows become that group's cells; page 1 | `cells.read` | none | Focus moves to the card title; the live region says "Showing {count} cells in {group}" | The card's error state; the select keeps its value |
| Show all groups | "All groups" in the select, or tertiary small "Show all groups" | Drops `?group=` | `cells.read` | none | The group rows return | As above |
| Switch the view (the inventory's) | "View": "Heatmap", "Table", "Map" | Sets `?view=` (left out for the heatmap); the map loads on demand | `cells.read` | none | The view changes; "Showing the {view}" | The view's error states |
| Add or remove a filter | "Add filter", a chip's label, a chip's remove button | O15 opens, or the value leaves the query; page 1 | `issues.read` for O15; removing needs none beyond the page | none | As D2 | O15's own messages |
| Open a cell (the inventory's) | A cell row's name; a cell in the site list; a sector on the map [DID · Key screens] | D5 `/cells/[cellId]` | `cells.read` | none | D5 opens | A8 for a cell not assigned to a Field engineer |
| Show more | Tertiary small "Show more" under the cells or the sites | Loads the next 50 with the cursor | `cells.read` | none | Rows added; focus stays; "{count} more loaded" | An inline row "Couldn't load more." with "Retry" |
| Select a site | A site row in the list, or a marker on the map | Opens the site's cells in the list and eases the map to it | `cells.read` | none | "{site}: {count} cells, {state}" | — |
| Preview an issue | Tertiary small "Preview issue" on a cell in the list ("a site on D6" [06b · Overlays]) | Sets `?issue=`; O16 opens | `issues.read` | none | O16 opens | Disabled with its reason without `issues.read` |
| Zoom, pan, fit | The map's buttons; the arrow keys, + and − on the focused map | The camera moves | `cells.read` | none | The map moves | — |
| Open the capacity forecast | Tertiary "Open the capacity forecast" in the header | D8 `/forecasts`, with `?group=` when a group is picked [D8 §3] | `forecasts.read` | none | D8 opens | Disabled with its reason |
| Open data health | Tertiary in the data-health strip | E4 for `partial.load_id` | `loads.read` | none | E4 opens | Disabled with its reason |
| Open data sources | Tertiary in the stale banner | J7 | `sources.read` | none | J7 opens | Disabled with its reason |
| Open sites and cells | Tertiary in the list's banner, or small secondary in the no-groups state | J9 [06b · J9] | `cells.read` with `sites_and_cells` | none | J9 opens | Hidden with the flag off |
| Retry | "Retry" in an error state | Loads that part again | `cells.read` | none | The part appears | The error stays, with its reference |

A disabled action stays focusable (`aria-disabled`) and shows its reason from `required_roles` [06 §8; 0009 · C13]. The page writes nothing.

## 8. States

| State | When | Exact copy | Scenario |
| --- | --- | --- | --- |
| Default, page | loaded | Title "Network health". Line "Each cell against its own normal, to {day}. Days in {zone}." Button "Open the capacity forecast". Labels "Group" (first option "All groups") and "View": "Heatmap", "Table", "Map". "Add filter" | default |
| Default, heatmap | `?view` heatmap | Without a group: "Groups by day" · "Cells below their own normal, by group and day" [board d1-home]. With one: "{group}: cells by day" · "Each cell against its own normal, by day" · "Show all groups". Legend "Normal", "Far below normal", "Critical day", "No data". Footer "Showing {shown} of {total} cells", "Show more" | default; `heatmapNorthCells` |
| Default, table | `?view=table` | Caption "{Groups, or the cells of {group}} by day, to {day}". Headers "Group" or "Cell", then each day. A square in words: "Far below normal, critical day"; a group adds "{below} of {total} cells below normal"; a cell adds "{kpi} {value} vs {normal}" | default, `?view=table` |
| Default, map | `?view=map` | Legend "Critical", "Major", "Minor", "Within normal", "No data" · "States on {day}". Buttons "Zoom in", "Zoom out", "Pan north", "Pan south", "Pan west", "Pan east", "Fit to sites". Attribution "© OpenStreetMap contributors". List "Sites" · "{count} sites · worst first"; a site "{code}" · "{cells} cells"; a cell "Preview issue"; a site without coordinates "No coordinates" | default, `?view=map` |
| Loading | first load | Heatmap: six rows of 14 squares and their labels in skeleton, the axis and the legend; map: the map's block and eight list rows; `aria-busy="true"` | slow |
| Empty, no data | nothing analysed yet | Full card, the Cards board's form: "No network data yet" · "Network health fills after the first daily file is analysed." · small secondary "Upload files" (E3, with `files.upload`) | empty |
| Empty, no groups | "All groups" and no group | "No groups yet" · "Groups arrive with the sites and cells import." · small secondary "Open sites and cells" | `heatmapEmpty` |
| Empty, no match | the filters match nothing | "No cells match these filters" · "Clear a filter to see more." · small secondary "Clear filters" | default, with filters that match nothing |
| Error | a read fails | "Couldn't load the heatmap" or "Couldn't load the sites" · the shared cause line and "Nothing was lost." (06 §9) · "Reference {traceId}" · small secondary "Retry". The groups list: "Couldn't load the groups.", as D8 | error |
| Map failed | the tiles fail, or no WebGL | In the map card: "Couldn't load the map. The list still shows every site." · "Retry"; or "This browser can't draw the map. The list still shows every site." The list keeps working | test doubles |
| Rate limited | 429 | The error state with "Too many requests. Try again in {seconds} seconds."; Retry waits until then | error, with `problemFixtures.rateLimited` |
| Group not found | `?group=` names no group | "This group no longer exists" · "Show every group instead." · small secondary "Show all groups" | an unknown group |
| No permission | no `cells.read`, or 403 | Access denied (A8) in place. Without `issues.read`, "Add filter" and "Preview issue" are disabled with the reason | no permission |
| Release off | `web_workspace` off | A9 in place; no Network health item in the rail | the toolbar's release MVP |
| Partial data | `partial` set | The data-health strip: "**Some data is missing for {day}.** Alarm data · Missing. 3 of 4 files loaded; the heatmap may change." · tertiary "Open data health" [05 §11] | partial |
| Not enough data | squares with no normal yet | The missing square, tooltip "No normal yet: {have} of {needed} days"; a row with none at all says so in its sentence | `heatmapNoBaseline` |
| No coordinates | `without_coordinates` above 0 | Compact info banner in the list: "**{count} sites have no coordinates,** so the map leaves them out. They are in this list." · tertiary "Open sites and cells" | default, `?view=map` |
| Stale | `stale` set | `StaleBanner`: "**Stale data.** Last file {date} · {time}, usual time {usual} ({zone}). The latest days may be missing." · tertiary "Open data sources" | `heatmapStale` |

Waiting for approval, Offline, Validation and Success do not apply: the page holds no approval, form or write.

## 9. Overlays and emails

- **O15 Filters.** Opened by "Add filter" or a chip's label. Passed: the page (D6) and the current `?band=`, `?severity=`, `?kpi=`, `?cause=` and `?period=`; the group stays in D6's own select [06b · Overlays; O15 spec, 1C]; the period sets the heatmap's days, 14 by default [board d1-home]. On apply O15 writes the query and the view reloads; on close focus returns to the trigger.
- **O16 Issue preview.** Opened by "Preview issue" on a cell in the site list [06b · Overlays]. Passed: `?issue=<top_issue_id>`. A drawer over the map's end, as its spec decides; on close `issue` leaves the address and focus returns to the button.
- O15 and O16 belong to `worklist` and open here from `network`: 06 Q20 (Q4).
- O14 Session ending at the root; the frame's O1 to O4 (C1). O4's help: "The heatmap shows how far groups and cells fell below their own normal each day. The map colours each sector by its worst issue on the latest day."
- **Emails.** D6 sends none.
- **Live updates.** The store reloads when the events store reports a finished daily analysis, keeping the view on screen; the event name is fixed with the contract [06 §6.5].

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The columns that hold lists, tables, charts and grids take the room; side columns, forms, menus and dialogs keep their desktop width |
| Desktop, 1280 and up | The heatmap at full width; the map and the list side by side (they need 956) |
| Laptop, 1024 to 1279 | The icon rail; padding 24 [02 · DS4]; at 1024 the list wraps under the map at full width |
| Tablet, 768 to 1023 | The menu sheet; the controls wrap; the heatmap fits; the map, then the list; targets 44 on coarse pointers [02 · DS5] |
| Phone, under 768 | Padding 16. The controls stack at full width. The heatmap keeps its 14 columns beside the label column, as D1's card does at 383 wide; the legend wraps. The table view scrolls sideways with its first column pinned. The map takes its proposed phone height and pans with two fingers, so one finger scrolls the page (MapLibre's cooperative gestures; inferred); the list follows it |

## 11. Motion

- The page-change preset (fade, 8 px rise, `--dur-panel`) [06 §4]; reduced motion: fade.
- The views swap without motion. Squares and rows appear without motion, no stagger [02 · P42]; "Show more" adds rows without motion.
- The map's camera eases to a selected site, or on "Fit to sites", at `--dur-panel` (proposed, as a chart's data transition [05 §8]); reduced motion: it jumps. Zoom and pan buttons move it without easing.
- Tooltips fade over `--dur-menu`, instant under reduced motion. Skeletons pulse, still under reduced motion.

## 12. Accessibility

- `main` holds an `h1` "Network health"; card titles are `h2`. The select and the segmented control are labelled "Group" and "View".
- **Heatmap.** A group row's name is a button, "Show the cells in {group}"; a cell row's name a link, "Open {cell}". Each row's squares are one `role="img"` with a sentence built from the data by `lib/format`: "{name}: far below normal on 16 and 17 Nov, critical on 17 Nov; normal on the other 12 days." The table view gives every square in words, with `th` for days (`scope="col"`) and names (`scope="row"`) [06 §10].
- **Map.** The canvas is named "Map of {count} sites in {group or 'every group'}" and pans and zooms from the keyboard when focused. Every move a drag makes has a button [DID · Accessibility; WCAG 2.5.7]. The list holds every site and cell with its state in words, so nothing lives only on the map; markers carry their state's icon. The attribution link takes focus.
- Levels are strengths of the text colour, as D1 draws them, plus the ring and the words in tooltips and the table, so no level rests on colour [05 §3.3].
- One polite live region announces the group, the view, "Show more" and a selected site.
- `--focus-ring` on every control; AA in both themes; the status colours on the tiles at 3:1 (Q5); cards solid under reduced transparency or solid surfaces (P43).

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | With `web_workspace` off the route is A9 and the rail has no Network health item | "D6 is not found with the flag off" |
| 2 | The heatmap draws D1's six groups over 14 days with D1's levels, rings, axis and legend | "D6 draws the group heatmap as D1 does" |
| 3 | Picking a group sets `?group=` and shows its cells against their own normal; "Show all groups" returns | Playwright: "D6 picks a group and shows its cells" |
| 4 | A day with no level is the missing square with its reason, never Normal | "D6 never shows a missing day as normal" |
| 5 | The table view lists every square in words | "D6 shows the heatmap as a table" |
| 6 | `?view=map` loads the map and the list; the list holds every site, those without coordinates too | Playwright: "D6 shows the map with its list of sites" |
| 7 | A cell row, a sector and a list cell open D5; "Preview issue" opens O16 with `?issue=` | Playwright: "D6 opens a cell and previews its issue" |
| 8 | Zoom and pan work with buttons and keys | Playwright: "D6 moves the map without dragging" |
| 9 | A tile failure leaves the list working, with its copy | "D6 keeps the list when the map fails" |
| 10 | Empty, error, partial, stale and no-permission states show their copy | "D6 shows its states" |
| 11 | MapLibre loads only with the map view | Playwright: "D6 loads the map library only for the map view" |
| 12 | Under 768 the controls stack, the heatmap keeps its columns and the list follows the map | Playwright: "D6 fits a phone" |
| 13 | No serious or critical axe violation in both themes at 1440, 1024 and 390, in each view | Playwright: "D6 passes accessibility checks in both themes" |

**Before the V1 build:**

- **Q1 · The heatmap's rows.** The inventory says "cells by day against each cell's normal"; D1 draws groups by day. Options: (a) groups first, then a group's cells once it is picked (this spec); (b) one group's cells only, the first group by default; (c) every cell at once. Recommendation: (a): it opens as D1 draws it, and the cells are one click away. Also which groups the top level lists: clusters, as the inventory's "cluster heatmap" says, or every kind (region, cluster, vendor, custom). Recommendation: clusters.
- **Q2 · What colours the map.** Proposed: the worst severity of a cell's issues on the latest analysed day, "Within normal" without one, "No data" when its data is missing; a site takes its worst cell [DID · Key screens: "coloured by their worst KPI"]. Recommendation: accept; D5's header pill follows the same rule (D5 · Q2).
- **Q3 · Values no source gives.** The words for levels 1 and 2 ("Slightly below normal", "Below normal"); 14 days by default, as D1; the sector's angle and length, the marker's size, and the map's height on desktop and on phones, named at step 2.2. Recommendation: accept.

**Settled by ADR 0010 (20 Nov 2026):**

- **Q4 · ADR 0010 (06 Q20):** O15 and O16 belong to `worklist`; D6's route mounts them from one public entry.
- **Q5 (architect) · Map tiles.** Self-hosted tiles and a style for each theme, for SaaS, self-hosted and air-gapped installs: where they are served, how they are updated, and their colours under the status colours at 3:1 [06 §10].

**For a later step:**

- **Q6 · Contract (step 2.5).** The heatmap and sites reads, against 04 §4's mapping to the group series and `/kpi-queries`; the level cut-offs, which stay in the API; `?view=table` in 06b's D6 row.
- **Q7 · Size.** MapLibre GL is a large library against the 200 KB route budget; it loads only with the map view [06 §16]. Measured at step 2.1, with whether a chunk loaded on demand counts.
- **Q8 · Kit.** The missing square, the row actions and `MapPanel` join the kit gallery (step 2.3); K14's spec adds its own map form.
- **Q9 · Group names.** D1's heatmap names six groups (North to Airport); D8's `groupsNorth` uses the Inputs board's "North cluster" and "South cluster". One groups fixture for `network` is chosen in the group review.

**Built in batch 3.8** (7 Dec 2026), on mock data behind its flag:

- Choices made while building and points still open: [notes](../reviews/3.8/notes.md); the endpoints: [contract](../reviews/3.8/contract.md).
- Decisions that wait for approval: P261 to P269 (02c §21).
