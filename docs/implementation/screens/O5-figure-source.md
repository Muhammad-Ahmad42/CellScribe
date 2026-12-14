# O5 · Figure source

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5, with [PLAN · heading] for the Product plan and [ARCH · heading] for the System Architecture. **Inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | O5 · Figure source |
| Opened from | A `FigureLink` in a note on D4 and G2, in a reply on F5, in an answer on D11 (V1), or in a fallback's facts table; a `SourceLink` on D4, F5 and D11; any address that holds `?figure=`, which is E6's only way in [INV · O5; 06b · Overlays; E6-Q3; D11 §9] |
| URL state | `?figure=<factId>`, a UUID [06b · O5]. Its nuqs parser lives in `lib/navigation`, so every opener and O5 read one key (**proposed**). Opening from a click adds one history entry, so Back closes O5; an address that arrives with the parameter adds none, and closing replaces it without the parameter (**inferred**) |
| Release | MVP, no flag [INV · O5]. V1 kinds, shown only when the API returns them, as D4-Q1 settled: alarm rows (`alarms`, proposed in 06b), change records (the change register), hourly rows (`hourly_data`); D11 opens it under `ask` |
| Label | confirmed [INV · O5; DID · Lineage]. The read, its fields, the dialog form and the removed forms are **inferred**; section 6 marks each |
| Can see it | The opener's capability [06b · O5]: `issues.read` on D4 and E6, `reports.read` on G2, `replies.read` on F5, `questions.ask` on D11. The API also checks the fact itself against its owner's capability, the owner being the facts packet's kind: issue, report, reply or answer, since an address can carry any ID (O5-Q3). A fact of an unknown, foreign or unreadable owner answers the same 404; facts of a reply answer 404 until batch 5.7, and of an answer until 5.9 (batch 5.4) |
| Can act on it | Close and show more rows: anyone who can see it. "Open data health" (E4): `loads.read`. The web never compares roles [0009 · C13] |

## 2. Reference

Partly designed.
- **Content.** The Cards board draws an open figure [board cards · Note]: the link takes its open state (`bg-accent-soft rounded-figure-link-open` [05 §10]) and a panel lists "Figure" · "51.5% · computed by code", "KPI" · "PSCell change success = successes ÷ attempts", "Cell and day" · "NR_0412_2 · 17 Nov 2026, 00:00–23:59", "Source" · "KPI_NR_17Nov.xlsx · load 019a8c3e". O5 keeps these four labels and words. Screenshots `reference/screenshots/cards--midnight.png` and `--daylight.png`.
- **Form.** The kit Dialog over the plain scrim, as the Dialogs and feedback board and the reject states of D4 and F5 draw it, with its close button in the corner [reference-design skill: overlays follow the Dialogs and Navigation boards; patterns · D4; board dialogs-and-feedback], at DS2's preview width. The Cards board's panel sits inside the note, but E6 and a shared address have no figure to anchor to, and the chain the database design asks for (rows, load, file hash, mailbox) outgrows a panel in a card [DID · Lineage]. Its radius 12 and 88 label column are board-only values (DS7). Decision O5-Q1.
- **Rows.** The Tables board's compact table, and its cards on phones [board tables].
- No designed screen draws O5, so it has no pixel test.

## 3. Purpose, entry points and exits

Show the computed fact behind one number, so a reader can trace it to its KPI, cells, period, formula, rows and input file, with the file's hash and load, and see that code computed it [INV · O5; DID · Principles 2].

- **The chain** [DID · Lineage]: sentence → note → facts packet, stored with its hash → KPI rows (cell, hour, slot) → load → file SHA-256 → email Message-ID → mailbox. O5 shows it from the figure down. A corrected file shows both loads [DID · Lineage].
- **Entry points.** Section 1. Every opener passes only the fact ID.
- **Exits.** Back to the opener, focus on the trigger; E4 for the load; more rows in place.
- O5's own figures are plain text: a second overlay over O5 would make three blurred layers [MP 6.12] (inferred).

## 4. Layout

**Kind:** a modal Dialog, centred in the viewport over the plain scrim [05 §7; P41]. **Size:** `max-w-dialog-preview`, 560 wide (DS2: a dialog with a preview); as tall as its content, at most the viewport less `p-dialog-viewport` (20) on each edge. The head stays; the body scrolls.

| Part | Rule | Kit and utilities |
| --- | --- | --- |
| Viewport | Fixed on the dialog layer, a centred grid, 20 from each edge | `fixed inset-0 grid place-items-center p-dialog-viewport z-(--z-dialog)`; `Scrim` `inset-0 bg-scrim` |
| Dialog | Glass, radius 16, padding 24, a column, gap 16 | `Dialog`: `glass rounded-lg p-6 gap-4 w-full max-w-dialog-preview max-h-full flex flex-col` |
| Head | A row, space between, top-aligned, gap 8. Title block, gap 4: `h2` "Source of 51.5%" (`text-dialog-title`, tabular); the line "PSCell change success · NR_0412_2 · 17 Nov 2026" (`text-body text-text-muted`, as D4's reject line). The close `IconButton` sm in the corner | `text-dialog-title`; `IconButton` sm `-mt-1 -me-2` |
| Body | A stack, gap 16, scrolling | `min-h-0 overflow-y-auto flex flex-col gap-4` |
| Marks | Compact banners, only when they apply (section 8) | `Banner` compact `py-banner-compact px-3` |
| The fact | A `dl` of two columns, gap 4 × 14, 13/20; terms Mist; figures tabular; IDs and hashes mono, wrapping anywhere. Its rows per kind are in 4.1. Under it a Mist line "Times in {zone}." [MP 7] | `grid grid-cols-[auto_1fr] gap-y-1 gap-x-meta-list text-secondary`; terms `text-text-muted`; `font-mono text-code wrap-anywhere`; `text-meta text-text-muted` |
| Source rows | `section`: a head row with `h3` "Source rows" (`text-label`) and the Mist count at the end; a compact `Table` in its frame, scrolling sideways when wide, 25 rows at most; tertiary sm "Show more rows" under it while more exist | `Table` compact; `Button` tertiary sm |
| Foot | A hairline above, 16 above it: tertiary sm "Open data health" at the start (with `loads.read` and a load); secondary "Close" at the end | `pt-4 border-t border-glass-line flex justify-between gap-2` |

### 4.1 What each kind of fact shows (inferred from [DID · Aggregation rules, Rollups and baselines, Lineage])

| Kind | Figure row | Other rows of the `dl` | Source rows columns |
| --- | --- | --- | --- |
| `kpi_value`: one cell, one KPI, one day (an hour in V1) | "51.5% · computed by code" [board cards] | "KPI" · "PSCell change success = successes ÷ attempts"; "Calculation" · "5,118 ÷ 9,930 = 51.5%"; "Cell and day" · "NR_0412_2 · 17 Nov 2026, 00:00–23:59" (V1: "Cell and hour"); "Coverage" · "24 of 24 hours" | Row, Cell, Day, the KPI, the two counters, Marks |
| `baseline`: a cell's normal | "74.5% · computed by code" | "KPI"; "Normal" · "The median of 54 of the 56 days to 16 Nov, without outage days or days with an open change"; "Range" · "71.8 to 77.2%, the 10th to 90th percentile"; "Cell" · "NR_0412_2" | Day, Value, File, Used: "Yes", "No · outage", "No · open change" |
| `aggregate`: a group or several days | "99.31% · computed by code" | "KPI" · "Availability = available time ÷ period time"; "Calculation"; "Cells and days" · "North region · {n} cells · 9 to 15 Nov 2026" | Row, Cell, Day, the KPI, its counters |
| `count`: cells that meet a condition | "22 · counted by code" | "Counts" · "Other cells in episode R-12 whose PSCell change success fell below their normal on 17 Nov"; "Cells and day" | Row, Cell, the KPI, Normal |
| `alarm` (V1) | "01:14 · from the alarm log" | "Alarm" · "X2 link alarm on site 0412"; "Raised" · "17 Nov · 01:14 · still active" | Row, Site, Alarm, Raised, Cleared |
| `change` (V1) | "CHG-2291 · from the change register" | "Change" · its title; "Registered" · its time | none |

Every kind read from a file adds: "Source" · "KPI_NR_17Nov.xlsx · load 019a8c3e" [board cards]; "Loaded" · "18 Nov · 06:12"; "File hash" · "sha256 {64 hex}"; "Arrived" · "By email to {mailbox} · Message-ID {id}" or "Uploaded by {name}" [DID · Lineage]. A figure in a note, a reply or an answer adds "Facts packet" · "sha256 {hex}" with the Mist line "The numbers the text was written from" [ARCH · Key decisions 10]. A baseline's "Source" reads "{files} daily files, {first} to {last}"; each row names its file.

**Formula words** come from the KPI's aggregation rule, confirmed in [DID · Aggregation rules]: ratio with counters "{KPI} = {numerator} ÷ {denominator}"; ratio without counters "{KPI}: the file's rate, weighted by {weight KPI}", with the warning mark of section 8; volume "{KPI} = the sum of its values"; level "{KPI} = the mean, weighted by samples when the file gives them"; peak "{KPI} = the highest value"; availability "Availability = available time ÷ period time". Coverage adds "· {n} outage hours left out" when there are any [DID · Missing values and outages].

## 5. Components

- Kit: `Dialog`, `Scrim`, `IconButton` sm, `Button` (secondary; tertiary sm), `Banner` (info, warning; compact), `Table` compact with its phone cards, `Skeleton`, `ErrorState`, `VisuallyHidden`, `Tooltip`, `ActionButton` [05 §10; 06 §8, §9]. The trigger's open state is `FigureLink`'s, approved (P14). No new component.
- Icons, lucide names proposed for step 2.2 [05 §9]: `x`, `info`, `triangle-alert`, `chevron-down`.
- **Code home** (**proposed**, for 06 Q20; O5-Q5). Feature `worklist` [06 §2.2]: `components/figure-source-dialog.tsx`, `figure-source-facts.tsx` (the `dl`), `figure-source-rows.tsx`, `figure-source-marks.tsx`; `services/facts-service.ts` with `.mock.ts` and `.http.ts`; `store/fact-store.ts` in the workspace's registry, keyed by fact ID [06 §6.3]; `hooks/use-fact.ts`; `lib/fact-words.ts` (4.1's sentences, through `lib/format`). Each opener's route mounts O5 from `worklist`'s public entry, as E6's route composes three features [06 §3.1; E6 §5]; openers only set the parameter, so no feature imports another (P39). Copy in `worklist` [06 §12].

## 6. Data

One read, **inferred**: no source endpoint reads a single fact, while "the API exposes the chain on each note" [DID · Lineage; 04 §9.3]. `GET /v1/workspaces/{workspaceId}/facts/{factId}`, its first 25 rows inside; more with `GET …/facts/{factId}/rows?limit=25&cursor=`. Fixtures in `features/worklist/mocks/facts.fixtures.ts`. Instants arrive in UTC and show in the workspace zone; days are `YYYY-MM-DD` in that zone [DID · Conventions]. Figures use tabular numerals with units; a missing value is "—" with its reason, never 0 [DID · Missing values and outages].

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Fact | `{ id, kind, value, unit, missing_reason }`; `kind` as 4.1; `value` a number, a time or null; `missing_reason` `zero_division`, `nil`, `blank`, `not_a_number` (text in a number column, "Text in a number column"; batch 5.2), `outage` (as D2); a row's `missing` carries the same five codes | the KPI's | the title "Source of {value}"; the Figure row; null: "—" and "No value: /0 in the source" | → root | `factsFixtures.pscell17Nov` (51.5 %, NR_0412_2, 17 Nov [board cards; D4 §6]) |
| KPI and formula | `{ code, name, unit, agg, numerator_label, denominator_label, weight_kpi_name, approximate }` | — | 4.1's formula words | → `kpi`: `agg` and the weight from the catalogue [DID · Catalogue and slots; Network and KPI facts]; the counter labels **inferred**, as D4's nouns (backlog B14) | `pscell17Nov` ("successes", "attempts" [board cards]) |
| Calculation | `terms: [{ value, label }]`, the result | the KPI's | "5,118 ÷ 9,930 = 51.5%" | → `calculation` (**inferred**) | 5,118 and 9,930: D4's 9,930 attempts less its 4,812 failed [D4 §6] (**proposed**) |
| Scope | `{ cells: [{ id, name }], cell_count, group { id, name }, episode { id, name }, site }`, each part optional | cells | "NR_0412_2"; "North region · {n} cells"; "episode R-12" | → `scope` (**inferred**) | `pscell17Nov` (cell 4182 [DID · Examples]) |
| Period | `{ grain: day, hour or range, from, to }` | — | "17 Nov 2026, 00:00–23:59" [board cards]; "9 to 15 Nov 2026"; V1 "17 Nov 2026, 02:00–02:59" | → `period` | as above |
| Coverage | `{ hours, of, outage_hours }` or null | hours | "24 of 24 hours"; "21 of 24 hours · 3 outage hours left out" | → `coverage` [DID · Examples] | `pscell17Nov` (24 of 24); `.partialDay` (21 of 24, **proposed**) |
| Baseline | `{ window_days, days_used, window_end, p10, p90 }` | days; the KPI's | 4.1's "Normal" and "Range" | → `baseline` [DID · Rollups and baselines] | `.normalNr04122`: 56 days (D4's 8 weeks; D4-Q3), 54 used (**proposed**), to 16 Nov, 71.8 to 77.2 % [D4 §6] |
| Event (V1) | `alarm { name, site, raised_at, cleared_at }`; `change { id, title, registered_at }` | — | 4.1 | → `event` (**inferred**) | `.alarm0412` ("alarms_17nov.csv · row 233", raised 01:14 [board D4]); `.changeChg2291` [F5 §6] |
| Loads | `[{ id, state, loaded_at, superseded_by, file }]`; `state` `current` or `superseded` | — | "Source" · "{file} · load {first 8 of the ID}"; "Loaded" · "18 Nov · 06:12"; a replaced load adds "· replaced" | → `loads` [DID · Lineage; Time, loads and corrections] | load `019a8c3e…` (E4's `loadsFixtures.day17Nov`), loaded 2026-11-18T03:12Z [mock-api] |
| File | `{ name, sha256, received_at, via, uploaded_by_name, mailbox_name, message_id, retained_until, removed_at }`; `via` `mailbox` or `upload` | — | 4.1's "Source", "File hash", "Arrived"; the ID and hash in mono | → `loads[].file` [DID · Lineage; Stores] (fields **inferred**) | "KPI_NR_17Nov.xlsx" [board cards; E4 §6]; hash and Message-ID from faker on the fixed seed; "North operations mailbox" (F5's, **proposed**) |
| Rows | `{ columns: [{ key, unit, numeric }], data: [{ file_row, load_id, values, missing, marks }], total, next_cursor, removed_at, kept_for_days }`; `marks` `outage`, `partial_hour`, `corrected` | rows | header words by key in the namespace; "Row 14,220"; a mark as a Mist word; "1 row", "22 rows" | → `rows` [DID · Network and KPI facts: `flags`]; more rows as above (**inferred**) | `.x2Setup17Nov` ("kpi_daily_17nov.csv · row 14,220" [board D4]); `.episodeCells17Nov` (22 rows [board D4]); `.availabilityNorthWeek46` ("kpi row 174" [F5 §6]) |
| Facts packet | `{ id, sha256, created_at }` or null | — | "sha256 {hex}" | → `packet` [DID · Lineage; 04b · ai.facts_packet] | faker hex |
| Removed parts | `file.removed_at`, `rows.removed_at`, `kept_for_days` | days | section 8's banners | → as above (**inferred** from [DID · Retention]) | `.fileRemoved` (12 Aug 2026, file removed 10 Nov 2026 after 90 days, **proposed**); `.rowsRemoved` (V1, an hourly fact of 9 Oct 2025, rows removed after 13 months, **proposed**) |
| Me | zone, capabilities | — | "Times in Asia/Riyadh."; the E4 link | `GET /v1/me` | `lib/session/mocks/me.fixtures.ts` · `meFixtures.twoWorkspaces` (Manager, Asia/Riyadh), `.viewer`, `.engineer` |
| Error | `AppError` | seconds | section 8 | problem+json [06 §6.2] | `lib/mock/problem.fixtures.ts` · `problemFixtures.notFound`, `.forbidden`, `.timeout`, `.rateLimited`; new `.gone` (410 with `removed_at`, **proposed**) |

More fixtures, all **proposed**: `.approximate` (NR_0614_3 handover success sent without counters, weighted by data traffic [DID · Aggregation rules]); `.missingValue` (NR_0533_1 availability, "/0 in the source" [board tables]); `.replaced` (`pscell17Nov` whose file was replaced by "KPI_NR_17Nov_corrected.xlsx" on 18 Nov at 07:50, after the 07:00 report, as E6's `reportsFixtures.dataChanged`).

Scenarios [06 §7]: default `pscell17Nov`; partial `.partialDay`; slow; error (503); no permission (403). Empty and stale return the default: a fact is fixed in time and has no empty form. Set in tests: the other fixtures, 404 and 410.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Open | A `FigureLink` or `SourceLink` in an opener; an address with `?figure=` | Sets the parameter; O5 reads the fact | the opener's | none | Focus moves to the title; the trigger takes its open state | Section 8's error forms, inside O5 |
| Close | The close button "Close", the "Close" button, Escape, a press on the scrim | The parameter goes (section 1) | — | none | Focus returns to the trigger; with none on the page (E6, an address), to the page's `h1` (**inferred**) | — |
| Show more rows | Tertiary sm "Show more rows" | The next 25 rows join the table | as Open | none | Announced "{count} more rows" | An inline line "Couldn't load more rows." with "Retry"; the rows shown stay |
| Open data health | Tertiary sm "Open data health" | E4 `/w/[workspaceId]/analyses/loads/[loadId]` for the current load [06b · E4]; O5 closes with the page | `loads.read` | none | E4 opens | Hidden without `loads.read`, as D1 hides it |
| Retry | "Retry" in the error form | Reads the fact again | as Open | none | The fact shows | The error stays, with its reference |

## 8. States

| State | When | Exact copy |
| --- | --- | --- |
| Default | The fact loads | Section 4 and 4.1. Foot "Open data health", "Close". Close button "Close" |
| Loading | First read | The head shows "Source of {figure}" from the trigger's text, or "Figure source" from an address. The body: eight 12-high skeleton pairs in the `dl`'s two columns, then three 32-high rows; `aria-busy="true"` |
| Error | Time-out, network, 5xx | `ErrorState` in the body: "Couldn't load this figure's source" · the shared cause line and "Nothing was lost." (06 §9) · "Reference {traceId}" · "Retry" |
| Rate limited | 429 | As Error, with "Too many requests. Try again in {seconds} seconds."; Retry waits until then |
| Not found | 404: an unknown ID, or another workspace's | Title "Figure source". "No figure matches this link" · "The link may be wrong, or the figure belongs to another workspace." · "Close" |
| No longer kept | 410: the fact itself was removed after retention (**inferred**; O5-Q4) | "This figure's source is no longer kept" · "Its facts were removed on {date}, after the workspace's retention period. The audit log keeps their hash." · "Close" [DID · Retention; N18] |
| File no longer kept | `file.removed_at` set; the rows remain | Info banner: "**The file is no longer kept.** It was removed on {date}, after {days} days. Its name, hash and rows stay." "Arrived" keeps its text [DID · Retention: "hashes and metadata stay"] |
| Rows no longer kept | `rows.removed_at` set | Info banner: "**The rows are no longer kept.** They were removed on {date}, after {months} months. The figure, its formula and the file's hash stay." The rows section does not show |
| Replaced | A load is `superseded` | Warning banner: "**A corrected file replaced these rows.** This figure was computed from {old file}; {new file} replaced it on {date} at {time}." Both loads show under "Source", the old one with "· replaced"; "Open data health" opens the current load [DID · Lineage] |
| Partial coverage | `coverage.hours` below `of` | Warning banner: "**Part of the day is missing.** This figure covers {hours} of {of} hours." [DID · Principles 4] |
| Approximate | `kpi.approximate` | Warning banner: "**Approximate.** The file gives this rate without counters, so CellScribe weights it by {weight KPI}." [DID · Aggregation rules] |
| Missing value | `value` null | Figure row "— · No value: {reason}", such as "/0 in the source"; "Calculation" does not show; the row's cell reads "—" with the reason in its tooltip [board tables] |
| No permission | 403 | "You can't see this figure's source" · the API's reason from `required_roles`, such as "Needs the Engineer role." · "Close" [0009 · C13] |
| Not applicable | Empty, Stale, Waiting for approval, Validation, Success, Offline | A fact is fixed in time, holds no form and no approval; a lost connection is an error [06 §9] |

## 9. Overlays and emails

- O5 opens nothing over itself and sends no email. A fact for a figure held back by the number check can still be read: the fact is right, the model's sentence was not [07 §10].
- Over D11, an answer clears on reload, so D11 drops `figure` from the address when its answer is gone [D11 §8]; O5 follows the address.
- No live updates: a fact does not change. A corrected file makes a new load and shows as "Replaced" on the next read [DID · Time, loads and corrections].

## 10. Responsive behaviour

| Width | Form |
| --- | --- |
| Wide, 1600 and up | As desktop: an overlay keeps its size, and follows its trigger or edge (P156) |
| Desktop, 1280 and up | The dialog, 560 wide, centred, over the scrim |
| Laptop, 1024 to 1279 | The same |
| Tablet, 768 to 1023 | The same; hit areas 44 on coarse pointers [02 · DS5] |
| Phone, under 768 | The dialog fills the width less 20 each side, up to the viewport's height; the `dl` stacks each term over its value, gap 2, rows 10 apart; the rows table becomes cards [board tables], 8 apart, padding 12 × 14: "Row 14,220" (600) with its marks at the end, then "{column}: {value}" lines; the foot stacks "Close" over "Open data health", both full width |

## 11. Motion

| What | When | Motion | Reduced motion |
| --- | --- | --- | --- |
| Dialog | Open, close | Scale 0.98 to 1 with a fade over the scrim, `--dur-panel` [05 §8] | Fade |
| Trigger's open state | While open | Colour at `--dur-fast` | The same |
| More rows | Loaded | Rows join without motion; no stagger (P42) | The same |
| Skeleton | Loading | The pulse, 1.6 s | Still |

## 12. Accessibility

- **Role.** Radix Dialog: `role="dialog"`, `aria-modal="true"`, named by the `h2`, described by the line under it. Focus moves to the `h2` (`tabindex="-1"`) so the figure is read first; Tab stays inside; Escape closes.
- **Names.** The close button "Close"; "Show more rows, {remaining} left"; "Open data health for {file}". The hash reads its label first: "File hash, SHA-256, {hex}".
- **Facts apart from model text** [INV · E]: O5 holds only code's facts; "computed by code" and "counted by code" say so in words.
- **Table.** Caption "Source rows for {figure}"; `th` with `scope="col"`; a missing value reads "No value: {reason}"; marks are words.
- **Live region.** A polite `role="status"` inside O5 for "{count} more rows".
- **Contrast and surfaces.** AA in both themes, Mist on glass at 5.2:1 [05 §7]; the dialog turns solid with reduced transparency or solid surfaces (P43). Under 320 wide nothing scrolls sideways except the rows table in its frame.

## 13. Acceptance criteria, tests and open questions

| # | Criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | A figure on D4, F5, G2 and D11 sets `?figure=` and opens O5 for that fact; Back closes it | Playwright: "O5 opens from each opener and closes with Back" |
| 2 | An address with `?figure=` opens O5 over E6 and D4 on load; closing removes the parameter without a new history entry and focuses the `h1` | Playwright: "O5 opens from a shared address" |
| 3 | The default fact shows the Cards board's four rows with their words, the calculation, coverage, file hash, arrival and facts packet | "O5 shows the computed fact and its chain" |
| 4 | Each kind of 4.1 shows its rows and its rows table | "O5 shows each kind of fact" |
| 5 | "Show more rows" loads 25 more and announces them; a failure keeps the rows shown | "O5 pages through source rows" |
| 6 | File removed, rows removed and replaced show their banners and keep what stays | "O5 says what is no longer kept" |
| 7 | 404, 410 and 403 show their copy with "Close"; an error offers Retry with its reference | "O5 shows its error forms" |
| 8 | A missing value is a dash with its reason, never 0; partial coverage and approximate show their banners | "O5 never shows a missing value as zero" |
| 9 | "Open data health" opens E4 for the current load and is absent without `loads.read` | "O5 opens data health for the load" |
| 10 | Focus goes to the title, stays inside, and returns to the trigger | Playwright: "O5 keeps and returns focus" |
| 11 | 1440, 1024, 768 and 390 behave as section 10 | Playwright: "O5 at four widths" |
| 12 | No serious or critical axe violation in both themes, over D4 and F5 | Playwright: "O5 passes accessibility checks in both themes" |

**Approved by the user on 20 Nov 2026 (02b §5):**

- **O5-Q1 · P99:** the kit Dialog at 560 over the scrim, at every width and for every opener.
- **O5-Q2 · P99:** no download of the original file; O5 names it with its hash and load, and links to E4.

**For the architect, at the start of Phase 2 (02b §5):**

**Settled by ADR 0010 (20 Nov 2026):**

- **O5-Q3 · ADR 0010:** an opaque fact ID with a kind prefix; the API applies the owner's read check and answers 404 on failure.
- **O5-Q4 · ADR 0010:** a packet follows its owner; the 90-day rule covers prompt and response text only; the read answers 200 with `removed_at`, then 410. Packets join the retention table.
- **O5-Q5 · ADR 0010 (06 Q20):** (a); O5 lives in its feature, mounted by each opener's route from one public entry; its store moves to `lib/facts` if a third non-worklist opener appears.
- **O5-Q4 · What retention removes.** The retention table names files (90 days), hourly facts (13 months), daily facts (3 years), notes and reports (3 years) and prompts (90 days), but not facts packets [DID · Retention]; D11 keeps packets for the audit trail [D11 §3]. Whether a packet follows its note or the prompt rule, and whether a removed part answers 410 or 200 with its `removed_at`. Recommendation: packets follow their note; the read answers 200 with marks while the packet lives, and 410 after.

**Settled in the group review (main thread, 20 Nov 2026):**

- The 17 Nov load holds both `KPI_NR_17Nov.xlsx` (E4, the Cards board) and `kpi_daily_17nov.csv`. O5 names the file each fact came from; the figures of D4's board come from `kpi_daily_17nov.csv`, as that board cites.
- NR_0412_2's impact is D4's: 4,812 failed of 9,930 attempts in every fixture, with E6's units (failed, users, drops). The cause shares are D4's: 82, 14 and 4 %. The pattern boards' "2,140 attempts" is sample text.

**For a later step:**

- **O5-Q6 · Contract (step 2.5):** the fact's shape, rows paging, the counter labels in the KPI catalogue, `retained_until` and the 410 problem type.
- **O5-Q7 · Fixtures** (the file names are settled below): D11's fixture gives the 74.5 % normal one day's file, where a baseline spans its window; the group review builds D11's normal over its 28 days.
- **O5-Q8 · V1 kinds:** alarm rows under `alarms`, change records with D9, hourly rows under `hourly_data`.

**Answers to other specs:** D11-Q11: O5 reads an answer's fact through the same read, by ID. F5 line 130: a `SourceLink` passes its own source's `fact_id`, as D4 does, so O5 shows that row.

**Built in batch 3.3** (26 Nov 2026):

- Opens from `?figure=`; the route pages of D4, E6 and F5 mount it from `@/features/worklist`. Closing drops the parameter and returns focus to the opener.
- A removed fact answers 410 and shows its removal date; the ID passes through `pathSegment` (security W1).
- D4 still replaces the history entry when it opens (P201).
