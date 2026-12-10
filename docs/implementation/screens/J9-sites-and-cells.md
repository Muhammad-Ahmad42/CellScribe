# J9 · Sites and cells

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5. **Inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | J9 · Sites and cells [INV · J9] |
| Route | `/w/[workspaceId]/settings/sites`, route group `(app)`, inside the app frame (C1), with the settings menu's "Workspace" group [06b · J9]. Query: `?q=`, `?rat=`, `?region=`, `?cluster=`, `?cell=<cellId>` selects one row [06 §10] |
| Release | V1, flag `sites_and_cells` [06b · J9, Flags]. With the flag off the route is Page not found (A9) and the menu entry is hidden [06 §8]. In the MVP the minimal site and group upload is a section of J7 (P27), not this page |
| Label | confirmed [INV · J9; PLAN · Functionality map "Site and topology layer"]. `POST /topology-imports` and `GET /cells` are confirmed [DID · Endpoints]; the correction endpoint, the import file, and the neighbour columns are **inferred** (section 6) |
| Can see it | `cells.read`: Readers [06b · J9; 07b · 4]. A field engineer holds `cells.read` for assigned cells only, so this page is A8 for them (J9-Q5) |
| Can act on it | Import and correct a row: `cells.manage`, Workspace admin [07b · 4]. Everyone else sees the page with both actions disabled and their reason [06 §8] |

## 2. Reference

Not designed. It follows "List and queue · E7 Approvals" in its table form [patterns · E7], as D12 does: board `reference/extracted/boards/e7-approvals.html`, screenshots `reference/screenshots/e7-approvals--midnight.png` and `--daylight.png`. The search field and filters follow the Inputs board; the row editor is the kit Drawer of the Dialogs and feedback board, as F7's detail below 1280 [board dialogs-and-feedback]; rows become cards on phones as the Tables board draws them [board tables]. Pills and the empty, error and loading forms follow the Cards board [02 · P12].

## 3. Purpose, entry points and exits

Show where each cell sits (site, cluster and region, with coordinates, azimuth, band and neighbours), bring that data in from a file, and correct a row that came in wrong [INV · J9].

- The data is `net.site` (code, latitude, longitude), `net.cell` (site, name, technology, band, PCI, azimuth and, from 07b, `sector`), `net.cell_group` and `net.group_member` (region and cluster) and `net.neighbour` [DID · Schema definitions; 04b; 07b]. Complaint matching and the cell page (D5) use it [DM1; INV · D5].
- P27: the MVP has a minimal site and group upload inside J7, and the full page is V1 [02 · P27; 06b · J7]. When `sites_and_cells` is on, the J7 section points here (J9-Q1).
- **Entry points.** The settings menu; a link from D5 for a cell without a site (inferred); the address typed, with `?cell=`.
- **Exits.** A cell's name opens D5 (`cells.read`) [06b · D5]; "Open data sources" to J7 for the feed that carries the file.

## 4. Layout

Inside C1; main as the shell gives it, 1180 wide at most, padding 24 × 28 × 40, regions 20 apart [patterns · shell]. Page layout as C1 §4.4 (P71): the settings menu comes first, then a content column holding the page header, the banner slot and the body, so the menu is first in the keyboard order at every width. From 1024 they sit side by side, 20 apart (`gap-page-region`); below 1024 they stack, the menu's full-width secondary Button "Sites and cells" first.

1. **Settings menu** (`SettingsMenu`, `column` from 1024, 240 wide) at the start; below 1024 the `disclosure` variant above the content column.
2. **Content column**, beside the menu, taking the rest of main with no narrower cap (864 wide at 1440), a stack, gap 20.
3. **Page header**, plain, as D12, first in the content column: the title and a Mist line; at the end, "Import sites and cells" (primary).
4. **Import panel** (only while open): a Card above the table, padding 18 × 20, gap 14: a Dropzone, the file's name, "Import" (primary) and "Cancel" (tertiary). After the file is read it holds the result summary (section 8).
5. **Search row**: a search field (`?q=`), a Select for technology (`?rat=`), one for region (`?region=`), one for cluster (`?cluster=`) and a Mist "{count} cells · {sites} sites".
6. **Cells table** in a card frame (`overflow-hidden`). Columns: Cell (name, technology and band as Mist, tabular), Site (code and "{lat}, {lon}"), Region and cluster, Azimuth, Neighbours, an action column ("Correct"). Sorted by name; a footer row with "Show more" when another page exists. A row that lacks a site shows a warning pill "No site".
7. **Row editor**: the kit Drawer (480 wide) opened by "Correct" or `?cell=`, holding the form of 6.2. Neighbours show in the drawer as a list, with their count in the table.

## 5. Components

- Kit [components; 05 §10]: `PageHeader`, `SettingsMenu` (C1), `Card`, `Table`, `Input`, `Select`, `Field`, `Dropzone`, `Drawer`, `Button` (primary, secondary, tertiary, small), `IconButton`, `Pill` (neutral, warning, outline), `Banner`, `Toast`, `Tooltip`, `Skeleton`, `LoadingState`, `EmptyState`, `ErrorState`, `VisuallyHidden`, `ActionButton`, `Gate`, `ResourceView` [06 §6.4, §8].
- No new component. A map is not drawn on this page; D6 owns the map [06 §10].
- Code home: feature `network` [06 §2.1; 06b]: `components/cells-table.tsx`, `import-panel.tsx`, `import-summary.tsx`, `cell-editor-drawer.tsx`, `neighbour-list.tsx`, `services/topology-service.ts` (`.mock.ts`, `.http.ts`), `store/topology-store.ts` in the workspace's registry, `hooks/use-cells.ts`, `schemas/cell-correction.ts`, `lib/cells-query.ts` (nuqs). Copy namespace `network`.

## 6. Data

### 6.1 The table

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Cell name | string | — | As the OSS spells it, 500; "NR_0412_2"; truncated with a tooltip [MP 7]; read only | `GET /v1/workspaces/{workspaceId}/cells` → `data[].name` [DID · Endpoints] | `features/network/mocks/topology.fixtures.ts` · `topologySample` |
| Technology | enum `NR`, `LTE`, `UMTS`, `GSM` | — | "5G NR", "LTE", "3G", "2G" in the pill | the same, `data[].rat` [DID · Schema definitions] | `topologySample` |
| Band | string | — | As given ("n78", "B3"); dash "No band in the file" when missing | the same, `data[].band` | `topologySample` |
| PCI | integer | — | Plain, tabular; dash with a reason when missing | the same, `data[].pci` | `topologySample` |
| Cell identity, ARFCN (optional, V1) | `eci` or `nci`, integer; `arfcn`, integer | — | Plain, tabular, in the drawer; dash "Not in the file" when missing. They let the field app name cells offline (P127; ADR 0010 · K4-Q3) | the same, `data[].eci`, `.nci`, `.arfcn` (**inferred** names; the site upload gains these optional columns beside PCI, extending P27) | `topologySample` (Site 0412's cells: PCIs 225 to 227); `topologyNoIdentity` (**proposed**) |
| Sector | integer | — | "Sector 2" (07b: `net.cell.sector`) | the same, `data[].sector` (**inferred**, 07b) | `topologySample` |
| Azimuth | integer, 0 to 359 | degrees | "120°", tabular; dash "No azimuth in the file" when missing | the same, `data[].azimuth_deg` | `topologySample` |
| Site | code, latitude, longitude | code; degrees | "0412" · "24.7136, 46.6753" at 4 decimals; latitude -90 to 90, longitude -180 to 180 (**inferred** bounds); dash "No site" when `site_id` is empty | the same, `data[].site` (**inferred** shape) | `topologySample`; `topologyNoSite` |
| Region, cluster | strings, from `net.cell_group` kinds `region` and `cluster` | — | Plain; dash "Not in a group" when missing | the same, `data[].region`, `data[].cluster` (**inferred**; the groups are not listed by any endpoint [04 §9.3]) | `topologySample` |
| Neighbours | integer count, and a list in the drawer | cells | "{n} neighbours", ICU plural; real zero allowed: "No neighbours" | `data[].neighbour_count`; the list `GET …/cells/{cellId}` → `neighbours[]` (**inferred**; V1 `net.neighbour`) | `topologySample`; `topologyNoNeighbours` |
| First seen, last seen | day `YYYY-MM-DD` | — | "First seen 3 Mar 2026" in the drawer | `data[].first_seen`, `last_seen` [DID · Schema definitions] | `topologySample` |
| Counts | integers | — | "{count} cells · {sites} sites" | `total`, `site_count` (**inferred**) | `topologySample` |
| Next cursor | string or null | — | "Show more"; 50 a page [DID · Conventions] | `next_cursor` | `topologyLong` (60 rows from faker on a fixed seed) |
| Workspace time zone | IANA zone | — | Named in the Mist line | `GET /v1/me` → `workspaces[].time_zone` [0009 · /v1/me] | `lib/session/mocks/me.fixtures.ts` · `meFixtures.workspaceAdminOnly` |

### 6.2 The import and the correction

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Import file | file | — | The accepted types and size are J9-Q2 | `POST /v1/workspaces/{workspaceId}/topology-imports` [DID · Endpoints] | `topologySample` (mock write replaces rows in memory) |
| Import result | counts: sites added, cells updated, rows skipped; row errors with the row number and a reason | rows | "{n} sites added · {n} cells updated · {n} rows skipped" | the same response (**inferred**; whether it is a job is J9-Q3) | `importResultClean`; `importResultWithErrors` |
| Corrected fields | site code, latitude, longitude, band, PCI, ECI or NCI, ARFCN, azimuth, sector, region, cluster | as 6.1 | Form fields; the cell's name and technology are read only (**inferred**: they are the OSS's own) | `PATCH /v1/workspaces/{workspaceId}/cells/{cellId}` with `If-Match` (**inferred**; none is named, J9-Q4) | `topologySample` |

Scenarios: default `topologySample`, empty `topologyEmpty`, partial `topologyNoSite` (cells without a site), slow, error (503), no permission (403), import with errors `importResultWithErrors`. Stale and Not enough data do not apply.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Search and filter | Typing (debounced), Selects | Sets `?q=`, `?rat=`, `?region=`, `?cluster=` | `cells.read` | none | The count updates; the live region says "{count} cells match" | Inline "Couldn't search." with "Retry" |
| Import | "Import sites and cells" opens the panel; choose a file; "Import" | `POST …/topology-imports`; the summary shows; the table reloads | `cells.manage` | none: an import updates rows by name and is read back in the summary (replace rules: J9-Q3) | Toast "Import finished · {n} cells updated"; the summary stays in the panel | Alert toast "Couldn't import the file" with "Retry"; row errors listed in the panel; nothing is half-applied (J9-Q3) |
| Correct a row | "Correct" or a row press opens the Drawer; "Save changes" | `PATCH …/cells/{cellId}`; the row updates in place | `cells.manage` | none | Toast "Cell saved · {cellName}" | Alert toast "Couldn't save the cell" with "Retry"; field errors under the fields; a 412 shows "Someone else changed this cell. Reload to see it." |
| Open a cell | The cell's name | Opens D5 | `cells.read` | none | D5 opens | — |
| Show more | Tertiary small "Show more" | Next page | as viewing | none | Rows added; focus stays | Inline "Couldn't load more cells." with "Retry" |

Without `cells.manage`, "Import sites and cells" and "Correct" are shown disabled, with the reason on hover and focus [06 §8].

## 8. States

| State | When | Exact copy |
| --- | --- | --- |
| Default | cells loaded | Title "Sites and cells". Line "Where each cell is: its site, region and cluster, with coordinates, azimuth and neighbours. Times in Asia/Riyadh." Button "Import sites and cells". Search label "Search cells and sites", placeholder "Search by cell name or site code". Caption "Cells and their sites". Headers "Cell", "Site", "Region and cluster", "Azimuth", "Neighbours". Row action "Correct" |
| Loading | first load (slow scenario) | The line and five table rows in skeleton, 56 high; `aria-busy="true"` |
| Empty | no cell yet | In the table card: "No sites or cells yet" · "Import a file of your sites and cells so reports and complaints can name places." · small secondary "Import sites and cells" (disabled with its reason without `cells.manage`) |
| Empty search | no match | "Nothing matches “{q}”" · "Try another name or site code." · "Clear search" |
| Partial data | cells without a site (`topologyNoSite`) | Pill "No site" on the row. Banner above the table: "**{n} cells have no site.** Cell pages and complaints can't place them until a site is added." |
| Import, reading | after "Import" | Button loading form; text "Reading {fileName}…" |
| Import, done | clean | Panel: "Import finished" · "{n} sites added · {n} cells updated · {n} rows skipped." · "Close" |
| Import, errors | rows skipped | Warning Banner in the panel: "**{n} rows were skipped.**" and a list "Row {row}: {reason}" (reasons: "Azimuth must be 0 to 359.", "Latitude must be -90 to 90.", "Cell name is missing.") |
| Validation | the editor or the file | Site code: "Enter a site code." Latitude: "Enter a latitude from -90 to 90." Longitude: "Enter a longitude from -180 to 180." Azimuth: "Enter a whole number from 0 to 359." PCI, cell identity, ARFCN: "Enter a whole number." File: "This file type isn't supported." or "This file is too large." (limits: J9-Q2). Input is kept |
| Error | the list fails | "Couldn't load the cells" · the shared cause line and "Nothing was lost." (06 §9) · "Retry" |
| Error, neighbours | the drawer's list fails | In the drawer: "Couldn't load the neighbours" · cause line · "Nothing was lost." · "Retry" |
| No permission | no `cells.read`, or 403 | Access denied (A8) in place. A viewer without `cells.manage` sees the page with its two actions disabled |
| Rate limited | 429 | Alert toast: "Too many requests. Try again in {seconds} seconds." |

Waiting for approval, Offline and Stale do not apply: nothing here is approved and no figure ages.

## 9. Overlays and emails

- O14 at the root; the frame's O1 to O4 (C1). O4's help (proposed): "Sites and cells tell CellScribe where each cell is. Import a file, then correct a row that came in wrong."
- No O-overlay is named. The import is an inline panel and the editor is the kit Drawer, as F7's detail and D12's add form (D12-Q3). No email.
- Unsaved edits in the drawer keep the unsaved-changes guard [06 §10].

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The settings menu keeps its width and the content column takes the room; side cards, forms and dialogs keep their desktop width |
| Desktop, 1280 and up | The menu first, with the content column beside it, 20 apart; all table columns; the Drawer over the page |
| Laptop, 1024 to 1279 | The icon rail; the menu stays at the start; "Region and cluster" folds under the cell name |
| Tablet, 768 to 1023 | The menu sheet and the full-width "Sites and cells" button for settings, first in the order, with the content column under it; padding 24 [02 · DS4]; "Azimuth" and "Neighbours" fold under the site; the Drawer is full width; targets 44 for coarse pointers [02 · DS5] |
| Phone, under 768 | The bottom bar; padding 16. Rows become cards [board tables]: name and technology pill, site and coordinates, region and cluster, "Azimuth {n}° · {n} neighbours", then "Correct". "Import sites and cells" sits under the line at full width. The filters stack; the Selects take the full width |

## 11. Motion

- The page-change preset (fade, 8 px rise, `--dur-panel`); reduced motion: fade [06 §4].
- The import panel opens with a height and fade change over `--dur-menu`; the Drawer slides over `--dur-panel`; reduced motion: both appear with a fade only. Toasts slide; reduced motion: fade. No list stagger [02 · P42]. Skeletons pulse, still under reduced motion.

## 12. Accessibility

- `main` holds an `h1` "Sites and cells". The search is a `role="search"` landmark with a visible label. The table has a caption through VisuallyHidden; `th` has `scope="col"`; a sticky header.
- Numbers use tabular numerals; coordinates are text, not a map. Missing values are a dash with the reason in the accessible name.
- The Drawer is a dialog: focus moves to its first field, is trapped, and returns to the "Correct" button on close; Escape closes it. The Dropzone is also a keyboard-operable file button. Import results and counts are announced in a `role="status"` region; a failed import is `role="alert"`; row errors form a list linked from the Banner.
- Keyboard order: the menu, "Import sites and cells", the search, the filters, the rows and their buttons, "Show more".
- Status is icon plus word [MP 6.11]. `--focus-ring`; AA in both themes; cards turn solid under reduced transparency (P43).

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | With `sites_and_cells` off the route is A9 and the menu entry is hidden | "J9 is not found with the flag off" |
| 2 | The table lists cells with site, region, cluster, azimuth and neighbour count | "J9 lists the cells" |
| 3 | Search and filters set the address and narrow the table | "J9 filters through the address" |
| 4 | A missing value is a dash with a reason; zero neighbours reads "No neighbours" | "J9 tells zero from missing" |
| 5 | Without `cells.manage`, Import and Correct are disabled, focusable, with a reason | "J9 explains the disabled actions" |
| 6 | Import posts the file and shows the summary and row errors | "J9 imports a file and shows its result" |
| 7 | Correct validates, patches with `If-Match` and updates the row | "J9 corrects a row" |
| 8 | A field engineer gets A8 | Playwright: "J9 shows Access denied to a field engineer" |
| 9 | Empty, error, no-match and no-permission states show their copy | "J9 shows its states" |
| 10 | Rows become cards under 768 | Playwright: "J9 shows cards on a phone" |
| 11 | No serious or critical axe violation in both themes at 1440, 1024 and 390 | Playwright: "J9 passes accessibility checks in both themes" |

**Before the V1 build:**

- **J9-Q1 (user) · J7's section.** P27 puts a minimal site and group upload in J7 in the MVP. When `sites_and_cells` is on: (a) the J7 section is replaced by a link to J9; (b) both stay. Recommendation: (a).
- **J9-Q2 (user) · The import file.** No source gives its format, columns, accepted types or size. Options: (a) CSV and Excel with the columns of 6.1, a limit set at step 2.5; (b) only CSV. Recommendation: (a). Neighbour lists in the same file or a second one is also open.
- **J9-Q3 (architect) · How the import behaves.** Whether `/topology-imports` is a job, whether it updates by cell name or replaces the site list, and whether a bad row stops the import or is skipped (the copy above assumes skipped). The endpoint's response is **inferred** and fixed with the contract at step 2.5.
- **J9-Q4 (architect) · Correcting a row.** The sources name no edit endpoint for cells, sites, groups or neighbours. Options: (a) `PATCH` on a cell, as 6.2 assumes; (b) corrections only through a new import. Which fields a correction may change, whether neighbours can be edited by hand, and whether groups are created here or only assigned are open. Recommendation: (a), without hand-edited neighbours.
- **J9-Q5 (user) · Field engineers.** 07b gives `cells.read` to field engineers, assigned cells only. Recommendation: they get A8 on this page, since it is an admin page; they reach cells through the field app.
- **J9-Q6 (user) · Audit.** Whether corrections and imports go to the audit log, as J10's changes do. Recommendation: yes.

**Settled by ADR 0010 (20 Nov 2026):**
- **P127 · ADR 0010 (K4-Q3, V1):** the site upload gains optional ECI or NCI, PCI and ARFCN columns, extending P27; the phone matches offline; samples keep raw identities. To be confirmed against a sample site export.
- **Not answered:** J9-Q3 and J9-Q4 stay open (the memos do not cover them).

**Built in batch 3.8** (7 Dec 2026), on mock data behind its flag:

- Choices made while building and points still open: [notes](../reviews/3.8/notes.md); the endpoints: [contract](../reviews/3.8/contract.md).
- Decisions that wait for approval: P261 to P269 (02c §21).
