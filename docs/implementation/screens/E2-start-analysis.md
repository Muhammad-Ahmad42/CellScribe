# E2 · Start analysis

Step 1C · 19 Nov 2026. Sources in brackets use the tags of 06, line 5. **Inferred** and **proposed** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | E2 · Start analysis |
| Route | `/w/[workspaceId]/analyses/new`, route group `(app)`, inside the app frame (C1); rail area Analyses [06b · E2] |
| Release | MVP (no flag). Groups exist in the MVP through the minimal site and group upload [02 · P27, N5] |
| Label | inferred [INV · E2]. The request body, the lists of loaded days and groups, and the form's rules are **inferred** or **proposed** (section 6) |
| Can see it | `analyses.run`: engineer and workspace admin [07b · 4; 06b · E2] |
| Can act on it | Run the analysis: `analyses.run`. Continue to upload: `analyses.run` and `files.upload` (engineer, workspace admin), since it opens E3 [06b · E3]. Cancel: anyone who can see it |

## 2. Reference

Not designed. It follows "Forms and settings · the Inputs and Cards boards" [reference-design skill], laid out as a form card with a side card, as E7's body sets a list column beside a side card [patterns · E7]; fields, help lines and messages follow B3's field rules [B3 · section 6].

- Board `reference/extracted/boards/inputs.html`: Select and menu ("KPI"; "Group" with "All groups", "North cluster", "South cluster"), Choices (checkboxes and radios in `cs-check`), Text fields ("Find a cell" with its search icon), Long text (a Textarea with a count line under it).
- Screenshots: `reference/screenshots/inputs--midnight.png`, `inputs--daylight.png`; `e7-approvals--midnight.png` for the body's two columns.
- The banner for a day already analysed takes its words from the Glass board's re-run dialog: "The analysis runs again on the same 4 files. Today's results stay in place until the new run finishes." [board glass] (Q3).

## 3. Purpose, entry points and exits

Choose the data, either days already loaded or new files, then the scope (cells, group, days) and the KPIs, and run the analysis or continue to upload [INV · E2].

- **Entry points.** E1's "Start analysis" [06b · E2]. E4's "Continue to analysis" when E4 was reached from here through E3 (`?from=new-analysis`): it returns with the days and the cells left out. E5's "Start a new analysis", which fills the form from that run. The address typed. Query parameters read as starting values: `first_day`, `last_day`, `exclude` (cell IDs), `run` (copy that run's scope); all **inferred** [06 §3.2].
- **Exits.** "Run the analysis" opens E5 for the new run, or E1 when one run per day starts (Q1) [06b · E2]. "Continue to upload" opens E3 with `?from=new-analysis`, the form kept as a draft [06 §5, §10; 02 · P35]. "Cancel" returns to E1.

## 4. Layout

Inside C1. Page header with breadcrumbs, as E6: crumbs "Analyses" › "Start analysis"; the title; a Mist line; no header actions, since the form's buttons end the form [patterns · Page header].

Body: a row that wraps, gap 20, aligned to the top [patterns · E7].

- **Form card**, `flex: 2 1 600px`, the content card's padding 18 × 20; fieldsets 20 apart; inside each, the `legend` in the label style and its controls 8 apart; controls 40 high; help and error lines 12/16 under their control [components · Field].
  1. **Data**: two radios, "Days already loaded" and "New files".
  2. **Days**, with "Days already loaded": two Selects in a row that wraps, "First day" and "Last day", each `flex: 1 1 200px`. With "New files", a Mist line instead: "The days come from the files you upload."
  3. **Cells**: three radios, "All cells", "A group", "Chosen cells". Under "A group", the Select "Group"; under "Chosen cells", the Textarea "Cell names" with a count line. When the address carries `exclude`, a line follows: "{count, plural, one {# cell left out} other {# cells left out}} after the data health check: NR_0107_2, NR_0233_1 and 1 more", with a small tertiary "Include them again".
  4. **KPIs**: two radios, "All KPIs" and "Chosen KPIs". Under "Chosen KPIs", the Input "Find a KPI" with its search icon, then one native checkbox per KPI, "{name} · {unit}", in catalogue order, and a count line.
  5. **Info banner**, when a chosen day already has a finished run (section 8).
  6. **Actions**, aligned to the end, gap 8: tertiary "Cancel", then the one primary: "Run the analysis" or "Continue to upload", by the Data choice [board cards: actions end with the primary].
- **Side card** `aside`, `flex: 1 1 300px`, the side card's padding 16 × 20: the title "What the analysis does"; an ordered list of the eight steps E5 shows, in `text-secondary` Mist [INV · E5]; a Mist 12/16 line "Days and times follow {zone} · UTC{offset}."

## 5. Components

- Kit [components; 05 §10]: PageHeader (crumbs), Breadcrumbs, Card (content; side), Field, Select (40, with typeahead, as approved for B3), Textarea, Input (leading icon), Checkbox (native, P44) and its radio form as the Inputs board draws `cs-check` with radios, Banner (info, critical), Button (primary; tertiary; tertiary sm), Toast, Skeleton, LoadingState, ErrorState, ActionButton [06 §8], VisuallyHidden. No new component: cells are typed or pasted, so no search with chips is needed (Q4).
- Code home: feature `analyses` [06 §2.2]: `components/start-analysis-form.tsx`, `components/data-fieldset.tsx`, `components/days-fieldset.tsx`, `components/cells-fieldset.tsx`, `components/kpis-fieldset.tsx`, `components/analysis-steps-card.tsx`; `schemas/start-analysis-schema.ts` (Zod); `services/runs-service.ts` (`start`), `services/load-days-service.ts`, `services/catalogue-service.ts` (groups and KPIs; Q5), each with `.mock.ts` and `.http.ts`; the form's draft in the drafts store under the workspace layout [06 §5]. Copy in `analyses`.

## 6. Data

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Loaded days | array of `{ day, file_count, cells_reported, cells_expected, health_score, run }`, `run` being `{ id, state }` or null | — | the day options, newest first: "17 Nov 2026 · 4 files · data health 92 of 100" | `GET /v1/workspaces/{ws}/load-days?limit=60` (**inferred**: the day's view of its current loads; E4, Q2) | `features/analyses/mocks/load-days.fixtures.ts` · `loadDaysFixtures.recent` (30 days to 17 Nov 2026), `loadDaysFixtures.none` |
| Groups | array of `{ id, kind, name, cell_count }` | cells | "North cluster · 214 cells", grouped by kind: "Regions", "Clusters", "Vendors", "Custom" | `GET /v1/workspaces/{ws}/groups` (**inferred**: no endpoint lists groups [04 · 9.3]); `net.cell_group` [DID · Network and KPI facts] | `groups.fixtures.ts` · `groupsFixtures.list` ("North cluster", "South cluster" [board inputs], "Central" [board E6]), `groupsFixtures.none` |
| KPI catalogue | array of `{ slot, code, name, unit }`; retired KPIs left out | — | "PSCell change success · %" | `GET /v1/workspaces/{ws}/kpis` [DID · Endpoints] | `kpis.fixtures.ts` · `kpisFixtures.catalogue` (the seven KPIs of the mock-api skill) |
| Time zone | IANA zone | — | the side card's line | `GET /v1/me` → `workspaces[].time_zone` | `lib/session/mocks/me.fixtures.ts` · `meFixtures.engineerNoApprovals` |
| Run request | `{ first_day, last_day, cells, excluded_cell_ids, kpi_slots }`; `cells` is `{ kind: "all" }`, `{ kind: "group", group_id }` or `{ kind: "list", names }`; `kpi_slots` null for all | — | — | `POST /v1/workspaces/{ws}/runs` with `Idempotency-Key` [DID · Endpoints, Conventions]; the body is **inferred** | `runs.fixtures.ts` · `runsFixtures.startRequest` |
| Answer | 202 `{ runs: [{ id, day, job: { id } }], job: { id } }`: each run has its own job, and `job` beside `runs` is the first run's (batch 5.3) | — | one run opens E5; several open E1 | the same (**inferred** shape; Q1) | `runCommandFixtures.started`, `runCommandFixtures.startedTwoDays`, `runsFixtures.startedSeveral` (three days) |
| Problem | problem+json with `errors[]` | — | each error under its field | 422 for unknown cells (at most 5,000 names), a day with no data, a range over 31 days (`range_too_long` on `last_day`), or cells left out that are not distinct positive numbers or are over 5,000 [DID · Conventions] | `runsFixtures.unknownCells` (on `cells.names`), `runsFixtures.noDataForDay` (on `first_day`) |

**Field rules** (proposed; Zod in the form, the API's `errors[]` on the same fields, input kept) [06 §10]:

| Field | Rule | Message under the field |
| --- | --- | --- |
| Data | one of two; "Days already loaded" is unavailable when no day is loaded | — (the option says why, section 8) |
| First day | required with "Days already loaded" | "Choose the first day" |
| Last day | required; on or after the first day | "Choose the last day" · "Choose a last day on or after the first day" |
| Group | required with "A group" | "Choose a group" |
| Cell names | required with "Chosen cells"; split on commas, spaces and new lines; repeats dropped | "Enter at least one cell name" |
| | 422 from the API | "These cells aren't in this workspace: {names}" |
| KPIs | with "Chosen KPIs", at least one | "Choose at least one KPI" |
| First day | 422: no current load for a chosen day | "No files are loaded for {day}. Choose another day or upload files." |

**Defaults** (proposed): "Days already loaded" when a day is loaded, else "New files"; both days the newest loaded day; "All cells"; "All KPIs". Values in the address replace the defaults; the kept draft replaces both when the person comes back from E3 (inferred) [06 §5].

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Run the analysis | Primary "Run the analysis" (Data: days already loaded), or Enter in a field | Zod, then `POST /runs` with an `Idempotency-Key` made once per click and reused on its retries [06 §6.4]. One run: E5. Several (one per day, Q1): E1 with `?trigger=manual` | `analyses.run` | none (Q3) | E5 opens with its steps; for several, E1 and a toast "{count} analyses started · one per day" | 422: messages under the fields. 5xx or time-out: critical banner. 429: toast. Input kept in every case |
| Continue to upload | Primary "Continue to upload" (Data: new files) | Zod on cells and KPIs; the form is kept as a draft; E3 opens with `?from=new-analysis` | `analyses.run` and `files.upload` | none | E3 opens | Disabled with its reason without `files.upload`, from `required_roles` [06 §8] |
| Include the cells again | Small tertiary "Include them again" | Drops `exclude`; the line goes | `analyses.run` | none | The status says "The cells are back in the analysis" | — |
| Cancel | Tertiary "Cancel" | Opens E1; the draft is discarded | — | the unsaved-changes guard when a field changed [06 §10] | E1 opens | — |
| Retry | "Retry" in an error state | Loads the days, groups and KPIs again | `analyses.run` | none | The form shows | The error stays, with its reference |

## 8. States

| State | When | Exact copy | Scenario |
| --- | --- | --- | --- |
| Default | the lists loaded | Title "Start analysis". Line "Choose the data, the cells and the KPIs. CellScribe ranks the issues and writes the notes." Legends and options: "Data" · "Days already loaded" · "New files", help "New files are uploaded and checked first."; "First day", "Last day", help "Only days with loaded files are listed."; "Cells" · "All cells" · "A group" · "Chosen cells"; "Group", placeholder "Choose a group"; "Cell names", placeholder "For example, NR_0412_2, NR_0415_1", help "Separate names with commas, spaces or new lines.", count "{count, plural, one {# cell} other {# cells}}"; "KPIs" · "All KPIs" · "Chosen KPIs"; "Find a KPI"; count "{chosen} of {total} KPIs chosen". Buttons "Cancel" and "Run the analysis" or "Continue to upload". Side card "What the analysis does": "Read the files", "Check data health", "Compare with baselines", "Match fault signatures", "Rank by impact", "Find likely causes", "Write notes", "Check every number"; "Days and times follow {zone} · UTC{offset}." | default |
| Already analysed | a chosen day has a finished run, and the scope is the whole day (all cells, all KPIs, none left out; Q2) | Info banner: "**{day} is already analysed.** The analysis runs again on the same {count} files. Its results stay in place until the new run finishes." For several days: "**{count} of these days are already analysed.** Their results stay in place until the new runs finish." [board glass] | default, with 17 Nov chosen |
| Loading | the lists are loading | The form card in skeleton: four legends (12 high) with two or three control blocks each (40 high, `rounded-control-sm`), a 40 button; the side card's lines; `aria-busy="true"` | slow |
| Error | the days or the KPIs fail | In the form card: critical icon, "Couldn't load the form" · the shared cause line and "Nothing was lost." (06 §9) · "Reference {traceId}" · small secondary "Retry" | error |
| Partial data | the groups fail alone | "A group" is unavailable with the line "Couldn't load the groups" and a small tertiary "Retry"; the rest of the form works | partial |
| Empty | no day is loaded | "Days already loaded" is unavailable, its line "No files are loaded yet. Choose New files to upload some."; "New files" is chosen | empty |
| No groups | the workspace has none | "A group" is unavailable, its line "No groups yet. A workspace admin adds them with the site and group upload in Data sources." [02 · P27; B5 · Q5] | `groupsFixtures.none` |
| Validation | Zod or a 422 | The messages of section 6 under their fields; focus moves to the first invalid field | `runsFixtures.unknownCells` |
| Working | the request runs | The primary keeps its label and shows its loading form; a status region says "Starting the analysis"; the fields are read-only until the answer | slow, on write |
| Error on start | 5xx | Critical banner above the actions: "Couldn't start the analysis. Your choices are kept. Try again." | error, on write |
| Error on start, time-out | no answer in time | Critical banner: "The request timed out. Try again; the analysis won't start twice." | error, with `problemFixtures.timeout` |
| Rate limited | 429 | Alert toast: "Too many requests. Try again in {seconds} seconds." | error, with `problemFixtures.rateLimited` |
| No permission | no `analyses.run`, or 403 | A8 in place | no permission |
| Success | 202 | E5 opens, or E1 with the toast of section 7 | default |

Stale, Not enough data, Waiting for approval and Offline do not apply: the page is one form. Whether the days hold enough history for baselines shows on E5 and E6, which have the figures.

## 9. Overlays and emails

- O14 Session ending, at the root: the values typed are kept as a draft and return after A6 (P35) [06 §5].
- No overlay of its own (Q3). No email.

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The columns that hold lists, tables, charts and grids take the room; side columns, forms, menus and dialogs keep their desktop width |
| Desktop, 1280 and up | The form card and the side card side by side (they need 920) |
| Laptop, 1024 to 1279 | The icon rail; padding 24; at 1024 the side card wraps under the form [02 · DS4] |
| Tablet, 768 to 1023 | The menu sheet; one column; the Selects' listboxes open as glass menus under their trigger and scroll in the space the viewport leaves; hit areas 44 on coarse pointers [02 · DS5] |
| Phone, under 768 | The bottom bar; padding 16. The two day Selects stack. The actions stack at full width, the primary on top, then "Cancel". The side card follows the form |

## 11. Motion

- The page-change preset from the template; reduced motion: the fade alone.
- A Select's listbox fades at `--dur-menu`; reduced motion: instant.
- The Group Select, the Textarea and the KPI list appear under their radio without motion, since 05 §8 has no reveal preset (inferred). Banners appear without motion. No list stagger [02 · P42].
- The primary's spinner while starting; under reduced motion it holds still and the label carries the meaning.

## 12. Accessibility

- The form is labelled by the `h1`. Each group is a `fieldset` with its `legend`; radios and checkboxes are native, each with its label.
- An unavailable option stays focusable (`aria-disabled`), and its line is tied to it with `aria-describedby`, so the reason is heard [06 §8].
- The Textarea's help and count are tied with `aria-describedby`; the count is not a live region, to avoid a reading on every key. "Find a KPI" filters the list below it, and a polite status gives "{count} KPIs shown" after the person stops typing.
- Errors: `aria-invalid` and `aria-describedby`; the first invalid field takes focus; the banner uses `role="alert"`; the primary carries `aria-busy="true"` while starting.
- Keyboard order: Data, the days, Cells and its field, KPIs and the list, "Cancel", the primary, then the side card. `--focus-ring` on each. AA in both themes; the cards turn solid under reduced transparency or solid surfaces (P43).

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | The primary reads "Run the analysis" for days already loaded and "Continue to upload" for new files | "E2 switches its main button with the data choice" |
| 2 | The day options list the loaded days, newest first, with their files and data health | "E2 lists loaded days with their data health" |
| 3 | Each rule of section 6 shows its message under its field, and nothing typed is lost | "E2 shows each field message under its field" |
| 4 | A 422 for unknown cells names them under "Cell names" | "E2 names the cells the workspace doesn't have" |
| 5 | "Run the analysis" sends `POST /runs` with an `Idempotency-Key`; one run opens E5, several open E1 with the toast | Playwright: "E2 starts an analysis and opens its progress" |
| 6 | "Continue to upload" opens E3 with `from=new-analysis`; coming back restores every choice | Playwright: "E2 keeps its choices across the upload" |
| 7 | `first_day`, `last_day` and `exclude` in the address fill the form, and the cells left out show their line | "E2 takes days and cells left out from the address" |
| 8 | With no group, "A group" is unavailable and says why | "E2 explains a group option with no groups" |
| 9 | Choosing a day already analysed shows the info banner | "E2 says when a day is already analysed" |
| 10 | A 5xx shows the banner and keeps the input; a retry sends the same `Idempotency-Key` | "E2 retries a start with the same idempotency key" |
| 11 | Without `analyses.run`, A8 renders in place | Playwright: "E2 shows Access denied without analyses.run" |
| 12 | No serious or critical axe violation in both themes at 1440 and 390 | Playwright: "E2 passes accessibility checks in both themes" |
| 13 | 1920, 1440, 1280, 1024, 768 and 390 behave as section 10 | Playwright: "E2 at the test widths" |

**Settled by ADR 0010 (20 Nov 2026):**

- **Q1 · ADR 0010 (E2-Q1):** (a); a multi-day request makes one run per day, at most 31 days. A request covering more than 31 days is refused with a 422 whose copy is not yet written (open: **E2-Q7**).
- **Q2 · ADR 0010 (E2-Q2):** (a); the run gains `kind` (`day` or `scoped`); only a `day` run supersedes; one issue per day, cell and KPI, the latest finished run winning.
- **Q5 · ADR 0010 (02b §1):** one read-only reader in `lib/reference` for groups, KPIs, causes and bands.

**For a later step:**

- **Q6 · Contract, step 2.5:** the run request and its 422 problem types; `GET /load-days` and `GET /groups`.

**Settled in the group review (main thread, 20 Nov 2026):**

- **Q3 · Confirming a run on a day already analysed.** No dialog: the info banner gives the facts before "Run", so no overlay joins the inventory's list.
- **Q4 · Chosen cells as typed names.** Cell names typed or pasted in the MVP, since the cell search is V1.
- **Q7 · Entry points.** 06b's E2 row now names E4 and E5.

**Built in batch 3.3** (26 Nov 2026):

- Submit calls `startRuns` with one key per press; one run opens E5, several open E1 (P200 asks whether at `?trigger=manual`, as this spec says, or `?state=running`, as built).
- A 422 puts each code on its field (`cells.names`, `first_day`, `last_day`); start failures are reachable through the variants `startFails`, `startTimesOut`, `startRateLimited`.
- From E4, the cells left out show as a count (P197); groups are a flat sorted list until Select has groups (P198).
