# J8 · File formats and mapping

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5, with [PLAN · heading] for the Product plan and [ARCH · heading] for the System Architecture. **Inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | J8 · File formats and mapping [INV · J8] |
| Route | `/w/[workspaceId]/settings/file-formats`, route group `(app)`, inside C1 with Settings current; "File formats and mapping" current in the settings menu [06b · J8; C1 §4.4]. Query (inferred) [06 §10]: `?source=<sourceId>`, the source shown, absent for the source whose last file is newest; `?show=unmapped`; `?from=setup` [B5 · Q6] |
| Release | MVP (no flag). The vendor counter dictionary is V1 [INV · J8; PLAN · Functionality map, Vendor KPI mapping] and is not drawn; its flag is named when V1 is planned |
| Label | inferred [INV · J8]. The column map and the KPI catalogue are the source's [DID · Table catalogue; Catalogue and slots]; the endpoints under `/sources` and `/kpis` are named there [DID · Endpoints]; the reads' shapes, the mapping rules and the formula edits are **inferred** or approved, P78 (J8-Q1 to J8-Q4) |
| Can see it | `sources.read`: Readers, that is WA, MG, RV, EN and VW [07b · 4] |
| Can act on it | Map a column, test on the last file, save the mapping, load the last file again: `sources.manage`, WA [07b · 4]. Change a KPI formula: `kpis.manage`, WA [06b · J8]. Upload files: `files.upload` |

## 2. Reference

Not designed. It follows "Forms and settings", the Inputs and Cards boards [reference-design], with both tables in E6's table frame: a toolbar with a title, a hint and a SegmentedControl, the table, a footer [patterns · E6]; the source switch is E7's Tabs [patterns · E7]; the test's rejected rows are E4's compact table [E4 §4]. Boards: `reference/extracted/boards/e6-analysis-results.html`, `e7-approvals.html`, `inputs.html` (Select and its listbox), `tables.html` (compact rows, cell rules, the phone cards). Screenshots: `reference/screenshots/e6-analysis-results--midnight.png`, `e6-analysis-results--daylight.png`, `inputs--midnight.png`, `tables--midnight.png`.

## 3. Purpose, entry points and exits

Show and change how the columns of each source's files map to the KPI model, and how each KPI is worked out, and test a change on the last file before saving it [INV · J8; DID · Other flows, Onboarding a source].

- **The model.** Each workspace has its own KPI catalogue; a KPI's slot is never reused [DID · Catalogue and slots]. A column map holds the vendor's headers mapped to KPI slots, versioned, for a source [04b · `kpi.column_map`]. A vendor pack fills both first; the first covers the Huawei NR daily workbook [DID · Catalogue and slots]. A rate comes with its counters when the file sends them; without them it is weighted by another KPI and marked approximate [DID · Aggregation rules].
- **Entry.** The settings menu; B5's "Upload a first file" step while the columns do not map (`?from=setup`) [B5 · Q2]; E3's "Open file formats and mapping" on a file not recognised and on its side card [E3 §7]; E4's failed banner [E4 §7]; J7's test results (`?source=`); J6's empty KPI table; the address typed.
- **Exits.** E4 for the file loaded again (approved, P78); E3 to upload a file; J7; B5 ("Back to setup"). Unsaved input raises the guard [06 §10].

## 4. Layout

Inside C1. Page layout as C1 §4.4 (P71): the settings menu comes first, then a content column holding the page header, the banner slot and the body, so the menu is first in the keyboard order at every width. From 1024 they sit side by side, 20 apart (`gap-page-region`); the content column takes the rest of main (864 at 1440), a stack, gap 20, with no narrower cap. Below 1024 they stack, the menu's full-width secondary Button "File formats and mapping" first.

1. **Settings menu**: the `SettingsMenu` column (240, from 1024) at the start; below 1024 the `disclosure` variant above the content column.
2. **Page header**, plain, first in the content column: with `from=setup`, the crumb row's small tertiary "Back to setup", as E3; title "File formats and mapping"; Mist line "How the columns of each source's files map to the KPI model."
3. **Banner slot**: the last file failed, columns not mapped, the test result, conflict, partial save, "can be read now" (section 8).
4. **Mapping frame** (E6's frame): the Tabs row, one tab per source in J7's order ("Watched mailbox", "Uploads"), on its hairline, padded 20 at the start; the toolbar: title "Columns in {file}", hint "Received {date} · {time} · read as {pack} · mapping version {n}", and at the end the SegmentedControl "All {n}" · "Not mapped {n}"; the table: "Column" (500), "Example" (Mist, tabular), "Maps to" (a 40-high Select), "State" (pill); the footer: "{mapped} of {total} columns mapped".
5. **Test result**, after a test: the result banner, then E4's compact frame of rejected rows.
6. **KPI formulas frame**, workspace-wide, outside the tabs: toolbar title "KPI formulas", hint "How each KPI is worked out across cells and days. Changes apply to files loaded from now on."; columns "KPI" (name 500, code Mist), "Unit", "Better when" (Select), "Kind" (Select), "Formula" (13/20 text), "Weighted by" (Select, or "—"); it scrolls sideways in its frame below `min-w-card-table`.
7. **Form footer**: secondary "Test on the last file", then primary "Save changes".

## 5. Components

- Kit [components; 05 §10, §10.1]: PageHeader, Card, Table (frame, sticky header, compact), Tabs, SegmentedControl, Select (typeahead, B3 Q8), Pill (success, warning, critical, neutral), Button (primary, secondary, secondary sm, tertiary sm), Banner (success, info, warning, critical), ViewOnlyBanner, Toast, Tooltip, Skeleton, LoadingState, EmptyState, ErrorState, VisuallyHidden, `ActionButton`, `Gate`, `SectionBoundary`; `SettingsMenu` (C1 §5). No new component.
- Code home, feature `admin` [06 §2.2]: `components/column-mapping-frame.tsx`, `column-mapping-row.tsx`, `mapping-target-select.tsx`, `mapping-test-result.tsx`, `kpi-formulas-table.tsx`, `kpi-formula-row.tsx`; `schemas/column-map-schema.ts`, `kpi-formula-schema.ts`; `services/column-maps-service.ts` (`get`, `save`, `test`, `reload`; `.mock.ts`, `.http.ts`); `store/column-map-store.ts` keyed by source, with J7's `sources-store` and J6's `kpi-catalogue-store`; `hooks/use-column-map.ts`; `lib/formula-text.ts` (labels only: the API's kind and columns become words). Copy in `admin`.

## 6. Data

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Sources | as J7 | — | the tabs | `GET …/sources` (J7) | `sourcesFixtures.receiving` |
| Column map | `{ source_id, version, saved_at, saved_by_name, vendor_pack, last_file { file_id, name, received_at, state }, columns[] }` | — | the toolbar hint; "mapping version 3" | `GET /v1/workspaces/{ws}/sources/{sourceId}/column-map` (**inferred**: "feeds and mapping" [DID · Endpoints]) | `features/admin/mocks/column-maps.fixtures.ts` · `columnMapsFixtures.huaweiNrDaily` |
| Column | `{ header, example, target, state }`; `target` is `{ kind, slot }`, `kind` one of `cell`, `date`, `kpi_value`, `kpi_numerator`, `kpi_denominator`, `ignored`, or null; `state` one of `mapped`, `not_mapped`, `ignored`, `not_in_file` | — | the header as the file spells it; the first non-empty example | → `columns[]` | `.huaweiNrDaily` (16 columns, all mapped), `.unmappedColumns` (3 more), `.formatNotRecognised`, `.noFileYet` |
| Save | `{ columns: [{ header, target }] }` | — | — | `PATCH /v1/workspaces/{ws}/sources/{sourceId}` [DID · Endpoints] with `If-Match`; a new map version (**inferred**) | the mock raises the version |
| Test | the draft `columns` | — | — | `POST …/sources/{sourceId}/test` with an `Idempotency-Key` [DID · Endpoints]; the draft in the body and 202 with a job (**inferred**, J8-Q6) | — |
| Test result | `{ state, file_name, rows_read, rows_rejected, cells, days { first, last }, reason, rejects[], rejects_next_cursor }`; `state` `passed`, `problems`, `failed` | rows; cells; days | section 8 | the job's result, read again on `job.progress` (inferred) | `features/admin/mocks/mapping-tests.fixtures.ts` · `mappingTestsFixtures.passed` (12,082 rows, 956 cells, 17 Nov), `.problems` (214 rejected), `.failed` |
| KPI catalogue | page of `{ slot, code, name, unit, better, agg, weight_slot, version }`; `agg` one of `ratio`, `sum`, `mean`, `max`, `min`, `availability` [07b · 2] | the KPI's unit | "Kind": Rate, Volume, Level, Peak, Minimum, Availability [DID · Aggregation rules] | `GET …/kpis`; `PATCH …/kpis/{slot}` with `If-Match` [DID · Endpoints] | `kpiCatalogueFixtures.exportKpis` (J6's), `.rateWithoutCounters` (adds "Data traffic", GB, Volume) |
| Formula | text built from `agg`, the mapped columns and `weight_slot` | — | Rate with counters: "Sum of {numerator} ÷ sum of {denominator}". Rate without: "Mean weighted by {KPI}, approximate". Volume "Sum"; Level "Mean"; Peak "Maximum"; Minimum "Minimum"; Availability "Available time ÷ period time" | `lib/formula-text.ts` from the two reads | as above |
| Load again (approved, P78) | — | — | — | `POST …/files/{fileId}/loads` with an `Idempotency-Key`; 202 with a job (**inferred**) | — |
| Me, error | as J6 | — | — | `GET /v1/me`; problem+json | `meFixtures.setupAdmin`, `.engineerNoApprovals`; `problemFixtures.timeout`, `.rateLimited`, `.contentChanged` |

- **Fixture columns** (**proposed**; the real headers come with the sample workbook, backlog B14): "Date" (2026-11-17), "Cell Name" (NR_0412_2), "PSCell Change Success Rate (%)" (51.5), "PSCell Change Successes" (5,110), "PSCell Change Attempts" (9,922), the same three for SgNB addition and RRC setup, "DL User Throughput (Mbps)", "Cell Availability (%)", "Call Drop Rate (%)" with "Call Drops" and "Call Attempts". `.unmappedColumns` adds "NR DL PRB Usage (%)", "Avg CQI" and "Max RRC Users". `.formatNotRecognised` holds KPI_NR_18Nov_new.xlsx, whose headers match nothing. NR_0412_2's figures agree with D4's "51.5%" and "4,812 failed".
- **Mapping rules** (approved, P78; Zod, and the API's `errors[]` on the same rows, each pointing at `/columns/{index}/target`, or at `/columns` for the cell and date rule): exactly one column for the cell name and one for the date: "Map one column to the cell name and one to the date"; a target once: "{target} is already mapped to {header}"; a numerator with its denominator: "Map the denominator too, or neither"; a Rate with no counters needs a weight: "Choose the KPI that weights this rate"; with no Volume KPI the Select is disabled: "Map a volume KPI first, such as traffic or attempts".
- **What a save changes.** Files loaded from then on use the new version; loads already made keep the version they were read with [DID · Lineage] (inferred).
- Scenarios: default `.huaweiNrDaily`; empty `.noFileYet`; error (503 on the map, or on the catalogue alone); slow; no permission (403); partial and stale behave as default; set in the test: `.unmappedColumns`, `.formatNotRecognised`, each test result.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Switch source | A tab; the arrow keys | Sets `?source=`, replacing the history entry; loads that source's map once | `sources.read` | the guard when the mapping is dirty | The tab's columns show | That frame's error state |
| Show all or not mapped | The SegmentedControl | Sets `?show=` | `sources.read` | none | The rows filter | — |
| Map a column | A row's "Maps to" Select | Changes the draft; the row's pill follows; nothing is sent | `sources.manage` | none | The status says "{header} mapped to {target}" | The rule's message under the Select |
| Change a formula | "Better when", "Kind" or "Weighted by" | Changes the draft; the formula text follows | `kpis.manage` | none | The formula text changes | The rule's message under the Select |
| Test on the last file | Secondary "Test on the last file" | `POST …/test` with the draft; the button shows its loading form and the status names each step; the result shows under the frame. Nothing is saved | `sources.manage` | none: a test writes no data | Banner of section 8 | Alert toast "Couldn't start the test" with "Retry". 409 (one test per source at a time): status toast "A test is already running for this source." Disabled: "No file has arrived from this source yet"; "Map the cell name and the date first" |
| Save changes | Primary "Save changes" | Zod check; then the map's `PATCH` (if changed) and one `PATCH …/kpis/{slot}` per changed KPI, each with `If-Match` and a key [06 §6.4] | per part; disabled "Nothing to save yet" | none | Toast "Mapping saved · version {n}" or "Changes saved" | 422 on the rows; 412 the conflict banner; one part fails: partial-save banner; 5xx critical banner; 429 toast. Input kept |
| Load the last file again (approved, P78) | Secondary sm "Load {file}" in the "can be read now" banner | `POST …/files/{fileId}/loads` | `sources.manage` | none | Toast "Loading {file}" with "Open data health" (E4 for the new load) | Alert toast "Couldn't load {file}" with "Retry". 409 (the file's last load didn't fail, or a load of it is running; **proposed**): the page reads the map again and the banner follows |
| Upload files | Small secondary in an empty tab | Opens E3 | `files.upload` | none | E3 opens | Disabled with its reason |
| Show more rows | Tertiary sm in the rejected rows footer | Next page | `sources.read` | none | Rows join | Alert toast "Couldn't load more" with "Retry" |
| Back to setup | Small tertiary in the crumb row | Opens B5 | — | the guard | B5 opens | — |
| Retry | An error state's "Retry" | That part again | `sources.read` | none | The part fills | The error stays, with its reference |

## 8. States

| State | When | Exact copy | Scenario |
| --- | --- | --- | --- |
| Default | the reads answer | Title "File formats and mapping". Tabs "Watched mailbox", "Uploads". Toolbar "Columns in KPI_NR_17Nov.xlsx", hint "Received 18 Nov 2026 · 06:12 · read as Huawei NR daily · mapping version 3"; segments "All 16", "Not mapped 0"; headers "Column" · "Example" · "Maps to" · "State"; footer "16 of 16 columns mapped". Formulas: headers "KPI" · "Unit" · "Better when" · "Kind" · "Formula" · "Weighted by"; "Higher", "Lower"; "Weighted by" reads "—" with "Not needed: the counters are mapped". Buttons "Test on the last file", "Save changes" | default |
| Column pills | per column | Mapped: success `circle-check` "Mapped". Not mapped: warning `triangle-alert` "Not mapped". Ignored: neutral `circle-minus` "Ignored". Not in this file: warning `triangle-alert` "Not in this file", line "Mapped in version {n}" | `.unmappedColumns` |
| Select options | "Maps to" | "Cell name", "Date", then for each KPI "{KPI} · value", "{KPI} · numerator", "{KPI} · denominator", then "Ignore this column" | default |
| Not mapped | columns not mapped | Warning banner: "**{count} columns in the last file aren't mapped.** CellScribe ignores them until you map them." | `.unmappedColumns` |
| Last file failed | the last file's columns match nothing | Critical banner: "**CellScribe couldn't read {file}.** Its columns don't match this mapping. Map the cell name, the date and the KPIs, test, then save." | `.formatNotRecognised` |
| Test passed | `passed` | Success banner: "**Test passed on {file}.** {rows} rows read · {cells} cells · {days} · no rows rejected. Save to use this mapping." | `mappingTestsFixtures.passed` |
| Test found problems | `problems` | Warning banner: "**The test found problems on {file}.** {rejected} of {rows} rows would be rejected." Then the frame "Rows the test rejected", headers "Row" · "Column" · "Reason", E4's reasons [E4 §6] | `.problems` |
| Test failed | `failed` | Critical banner: "**This mapping can't read {file}.** {reason}" with the reasons (**proposed**): "No column is mapped to the cell name.", "No column is mapped to the date.", "No column is mapped to a KPI.", "The file couldn't be opened." | `.failed` |
| Can be read now | saved, and the last file had failed (approved, P78) | Info banner: "**{file} can be read now.** Load it to check its data health." with "Load {file}" | `.formatNotRecognised`, after a save |
| Empty | no file from this source | In the frame: "No file from this source yet" · "Columns show here once a file arrives." · small secondary "Upload files" (Uploads tab) | empty |
| View only | no write capability | ViewOnlyBanner: "**View only.** {requiredRoles} can change the mapping." Selects read-only; the footer hidden | `meFixtures.engineerNoApprovals` |
| Loading | first read | The tab row; the toolbar's lines; eight rows of 48; the formulas frame's six rows; `aria-busy="true"` | slow |
| Loading a source | a tab not loaded | Eight skeleton rows in the panel | slow |
| Testing | the test job runs | The button's loading form; the status "Testing on {file}: {step}" ("Checking the file", "Checking columns", "Reading rows") | slow |
| Error | the map read fails | In the frame: ErrorState "Couldn't load the mapping" · the shared cause line and "Nothing was lost." (06 §9) · "Reference {traceId}" · "Retry" | error |
| Error, one part | the catalogue read fails | In the formulas frame: "Couldn't load the KPI formulas" · the cause line · "Nothing was lost." · "Retry" | error for one feature |
| Validation | Zod or 422 | The messages of section 6 under their Selects; the cell and date rule as a critical line under the toolbar; focus moves to the first invalid row | default |
| Saved | every part answers | Toast "Mapping saved · version {n}" | default |
| Partial save | one part fails | Warning banner: "**Some changes weren't saved.** {parts} saved; the rest are still in the form. Try again." | error for one feature, on write |
| Conflict | 412 | Warning banner: "**This mapping changed since you opened it.** Rows you didn't touch now show the latest version. Your changes are kept; test and save again." | `problemFixtures.contentChanged` |
| Error on save | 5xx or time-out | Critical banner: "Couldn't save the mapping. Your changes are kept. Try again." | error on write |
| Rate limited | 429 | Alert toast: "Too many requests. Try again in {seconds} seconds." | `problemFixtures.rateLimited` |
| No permission | no `sources.read`, or 403 | A8 in place; a 403 on save refreshes `/v1/me` and shows "You can't change the mapping." | no permission |
| Not applicable | Partial data, Not enough data, Stale, Waiting for approval, Offline | A mapping holds no data age, judgement or approval | — |

## 9. Overlays and emails

- No overlay of its own: a test and a save delete nothing, and a new version keeps the old one in the lineage. O14 at the root; typed changes are kept as a draft under P35. The frame's O1 to O4. O4's help (**proposed**): "How the columns of each source's files map to CellScribe's KPIs, and how each KPI is worked out. Test a change on the last file before you save it."
- J8 sends no email. A file that will not parse reaches the workspace admin as M10, which links to E4 [02 · N19; 06b · M10].

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The settings menu keeps its width and the content column takes the room; side cards, forms and dialogs keep their desktop width |
| Desktop, 1280 and up | Menu column first, with the content column beside it, 20 apart (864 at 1440); the mapping table fits; the formulas table may scroll in its frame |
| Laptop, 1024 to 1279 | Icon rail, padding 24; the menu stays at the start; both tables scroll sideways in their frames, headers sticky |
| Tablet, 768 to 1023 | Menu sheet; the `disclosure` menu first, then the content column; the tab row scrolls sideways and keeps the selected tab in view, as E7's; hit areas 44 on coarse pointers |
| Phone, under 768 | Bottom bar, padding 16. Columns become cards: the header (500) with its pill, "Example 51.5", the Select at full width. KPI formulas become cards: the name and unit, the three Selects stacked, the formula text. The footer's buttons stack at full width, the primary last |

## 11. Motion

05 §8 only; no list stagger. Page change: the template's preset (fade alone when reduced). Tabs and segments change colour at `--dur-fast`; the tab underline moves at once, as E7's. The listbox fades at `--dur-menu` (instant when reduced). Pills, rows and banners change without motion. The button's spinner while testing or saving (still when reduced). Toasts slide at `--dur-panel` (fade when reduced); skeletons pulse (still when reduced).

## 12. Accessibility

- `h1` "File formats and mapping". The tabs are a `tablist` named "Sources", the panel a `tabpanel` labelled by its tab (Radix). Each frame is a `section` with a visually hidden caption; headers `th scope="col"`.
- Each Select is named for its row: "Maps to, for column PSCell Change Success Rate (%)"; "Kind of PSCell change success". Errors use `aria-invalid` and `aria-describedby`; the first invalid row takes focus. The pill's word is read with the row.
- The SegmentedControl is a group named "Show" with `aria-pressed` [components · SegmentedControl].
- One polite `role="status"`: each mapping change ("{header} mapped to {target}"), each test step and its result ("Test passed.", "The test found problems.", "The test failed."). Failures use `role="alert"`; banners announce once.
- Keyboard order: the crumb row, the tabs, the segments, each row's Select, the rejected rows' "Show more rows", each formula row's Selects, "Test on the last file", "Save changes". `--focus-ring` everywhere; AA in both themes; frames solid under reduced transparency or solid surfaces (P43).

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | One tab per source; `?source=` selects one; with none, the source whose last file is newest | "J8 switches sources through the address" |
| 2 | Each column shows its header, example, target and pill; "Not mapped" filters with `?show=unmapped` | "J8 lists the columns of the last file with their state" |
| 3 | Choosing a target changes only the draft and announces it; each mapping rule shows its message | "J8 maps a column and checks the mapping rules" |
| 4 | "Test on the last file" sends the draft with a key and shows passed, problems or failed with their copy; nothing is saved | "J8 tests a draft mapping on the last file" |
| 5 | Save sends the map's `PATCH` and one `PATCH` per changed KPI, each with `If-Match`; the toast names the new version | "J8 saves the mapping and the formulas" |
| 6 | The formula text follows the kind and the counters; a Rate without counters asks for its weight | "J8 explains each KPI formula" |
| 7 | A file not recognised shows the critical banner; after a save, "Load {file}" starts its load and links to E4 | Playwright: "J8 fixes a file that couldn't be read" |
| 8 | A reader sees the page read-only with the view-only banner; without `sources.read`, A8 | "J8 is view only without sources.manage" |
| 9 | With `from=setup`, "Back to setup" opens B5; leaving with changes raises the guard | "J8 returns to setup and guards unsaved changes" |
| 10 | 412, a partial save and a failed read show their copy | "J8 shows its conflict and error states" |
| 11 | The five widths behave as section 10 | Playwright: "J8 at the test widths" |
| 12 | No serious or critical axe violation in both themes, default and with test results | Playwright: "J8 passes accessibility checks in both themes" |

**Approved by the user on 20 Nov 2026 (02b §3):**

- **J8-Q1 · P78:** once a mapping is fixed, "Load {file}" loads the last failed file again.
- **J8-Q2 · P78:** columns that match no KPI are ignored; custom KPIs are an add-on.
- **J8-Q3 · P78:** "Better when", "Kind" and "Weighted by" can change under `kpis.manage`; the unit never does.
- **J8-Q4 · P78:** the mapping rules of section 6 stand.

**Settled by ADR 0010 (20 Nov 2026):**

- **J8-Q5 · ADR 0010:** (a); one map per source, versioned; "copy from another source" for reuse.
- **J8-Q6 · ADR 0010 (J7-Q6):** a job (202); an optional draft map in the body; nothing written to `kpi`; the saved map's last result on `intake.source`, a draft's in the job; one test per source at a time (409). Batch 5.2 (decision 5): each result is kept as a test of its own for 30 days, a draft's too, and a test writes nothing to `kpi` or `net`.
- **J8-Q7 · ADR 0010:** a change makes a new map version from the next load; one job recomputes that KPI's rollups and baselines over the baseline window from stored inputs; finished runs, issues, notes and sent reports never change. A rate with counters recomputes; a rate without counters restarts its baseline from the change (the source keeps raw counters when a file sends them).

**For a later step:**

- **J8-Q8 · Contract (step 2.5):** the column map read and write, the test result with its rejects, and `POST /files/{id}/loads`; 06b's J8 row gains E3 and J7 as entry points and `?source=`, `?show=`.
- **J8-Q9 · The vendor counter dictionary (V1)**, the real headers and the KPI list wait for the sample workbook (backlog B14).

**Built in batch 3.6** (27 Nov 2026): Built in `features/admin` (`column-map-*`, `file-formats-*`). The column map saves on its own path with its own version (P235).
