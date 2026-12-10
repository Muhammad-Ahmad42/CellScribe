# O15 · Filters

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5. **Inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | O15 · Filters |
| Opened from | "Add filter", or an active chip's label, in D2's toolbar and in D6's controls [INV · O15; 06b · Overlays; D2 §9; D6 §9] |
| URL state | The filters themselves [06b · O15]: `?group=<groupId>`, `?band=n78,n41`, `?severity=critical,major`, `?kpi=<code>`, `?cause=<code>,<code>`, `?period=7d`. Lists are comma-separated and defaults are left out [06 §10] (**inferred**). Whether the drawer is open is not in the address. The six nuqs parsers live in `lib/navigation/issue-filter-params.ts`, so D2, D6 and O15 read one set (**proposed**) |
| Release | V1, flag `web_workspace` [06b · O15]. With the flag off D2 and D6 are Page not found (A9), so O15 never shows. Decision 1 of the inventory would bring it into the MVP with D2 [INV · Decisions; 02 · I1]. A V2 anomaly filter waits for `anomaly_detection` (D2-Q7) |
| Label | inferred [INV · O15]. The drawer form, the fields each page shows, the period's values, the bands read and the lists of values are **inferred** or **proposed**; section 6 marks each |
| Can see it | `issues.read` [06b · O15]: Workspace admin, Manager, Reviewer, Engineer and Viewer [07b · 4] |
| Can act on it | Apply, clear and remove a filter: `issues.read`. Without it "Add filter" is disabled with its reason [D6 §8]. The web never compares roles [0009 · C13] |

## 2. Reference

Not designed. It follows:
- **The chips.** The Tables board's toolbar: the active chip "Severity: Critical, Major" with its remove button "Remove the severity filter", and the "Add filter" chip with its plus [board tables]. Screenshots `reference/screenshots/tables--midnight.png` and `--daylight.png`.
- **The form.** The Dialogs and feedback board's Drawer and the Glass board's phone sheet, the closest designed overlays for a panel of fields [board dialogs-and-feedback · Drawer; board glass · Phone sheet]; glass is for "Drawers, such as the issue preview" [board glass]. The fields are the Inputs board's Select, Checkbox and SegmentedControl [reference-design skill: overlays follow the Dialogs and Navigation boards, forms the Inputs board]. Screenshots `dialogs-and-feedback--midnight.png`, `glass--midnight.png`, `inputs--midnight.png` and their Daylight pairs.
- **The rule.** "Filter bar and day picker: filters live in the URL, so a view can be shared" [DID · Components; Site map].

## 3. Purpose, entry points and exits

Narrow D2's issues, or D6's heatmap, table and map, by group, band, severity, KPI, likely cause and period, held in the address so a view can be shared [INV · O15; DID · Site map].

- **Entry points.** "Add filter" opens O15 with focus on its first field; a chip's label opens it with focus on that filter's field [D2 §7; D6 §7].
- **Exits.** "Apply filters" writes the address and the opener reloads from page 1; Cancel, the close button, Escape or the scrim close it unchanged. A chip's remove button drops one filter without opening O15 [D2 §7].
- **The fields each page shows** (**inferred**, O15-Q4):

| Field | D2 | D6 |
| --- | --- | --- |
| Group | Yes | No: D6's own "Group" select holds `?group=` [D6 §4] |
| Band, Severity, KPI, Likely cause | Yes | Yes |
| Period | No: the Day control stands in for it [D2 §9] | Yes: the days in the heatmap and the table, 14 by default [D6 §9; board d1-home] |

The pages' own parameters stay as they are: D2's `?day=`, `?sort=`, `?q=`, `?signature=`; D6's `?view=` and `?group=` [D2 §1; D6 §1].

## 4. Layout

**Kind:** a modal Drawer from the inline end, glass, over the plain scrim, from 768; a bottom sheet under 768 [05 §6.2, §7; board glass]. **Size:** `w-drawer`, 480 wide [board spacing-shape-and-layout · Drawer width; 05b], the viewport's full height; the sheet as section 10.

| Part | Rule | Kit and utilities |
| --- | --- | --- |
| Layer | Fixed on the dialog layer; the scrim under the drawer | `fixed inset-0 z-(--z-dialog)`; `Scrim` `inset-0 bg-scrim` |
| Drawer | At the inline end, full height; a column, gap 14; padding 18 × 18 × 16 [05 §10] | `Drawer`: `glass w-drawer rounded-s-lg pt-drawer-pad px-drawer-pad pb-4 gap-card-loose border-s border-glass-line` |
| Head | A row, space between, top-aligned. Title block, gap 2: `h2` "Filters" (`text-card-heading`, as the drawn drawer's title); the line "Choose which issues the worklist shows." on D2, "Choose which cells the heatmap and the map show." on D6 (`text-meta text-text-muted`). The close `IconButton` sm "Close the filters" [board dialogs-and-feedback · Drawer] | `text-card-heading`; `IconButton` sm `-mt-1 -me-2` |
| Body | Scrolls; the fields 16 apart, in the order below | `min-h-0 flex-1 overflow-y-auto flex flex-col gap-4` |
| Group (D2) | `Field` "Group": a `Select` with typeahead; first "All groups"; options grouped "Regions", "Clusters", "Vendors", "Custom" [E2 §6] | `Field`, `Select` |
| Band | `fieldset`, `legend` "Band"; one `Checkbox` per band, in a row that wraps, gap 8 × 16 | `Checkbox` |
| Severity | `fieldset` "Severity"; three `Checkbox`es, each label its status icon and word: "Critical", "Major", "Minor" [02 · S11] | `Checkbox`; icons `size-icon-sm` in `text-critical`, `text-warning`, Mist |
| KPI | `Field` "KPI": a `Select` with typeahead; first "Any KPI"; "PSCell change success · %" [E2 §6] | `Field`, `Select` |
| Likely cause | `fieldset` "Likely cause"; per family a Mist `text-label` heading, 8 above it, then its causes as `Checkbox`es, "X2 link degraded" | `Checkbox`; `text-label text-text-muted` |
| Period (D6) | `Field` "Period": `SegmentedControl` "7 days", "14 days", "28 days"; help "Sets the days in the heatmap and the table. The map shows {day}." | `Field`, `SegmentedControl` |
| Foot | Sticky at the foot, a hairline above, 16 above it: tertiary "Clear all" at the start; secondary "Cancel" and primary "Apply filters" at the end, gap 8 | `Button` tertiary, secondary, primary; `pt-4 border-t border-glass-line` |

### 4.1 The chips, in the opener's toolbar

- Active chips in the order group, band, severity, KPI, cause, period, then the "Add filter" chip with `plus` [board tables].
- Copy: "Group: North cluster", "Band: n78, n41", "Severity: Critical, Major" [board tables], "KPI: PSCell change success", "Cause: X2 link degraded", "Period: 7 days". With more than two values: "{first}, {second} and {n} more" (**proposed**); the full list in the chip's tooltip.
- Each chip: `Chip` active and removable (`aria-pressed`); its label is a button that opens O15 at that field; its remove button "Remove the {filter} filter" [board tables].

## 5. Components

- Kit: `Drawer`, `Sheet` (phone), `Scrim`, `IconButton` sm, `Button` (primary; primary block on phones; secondary; tertiary), `Chip` (active, removable; "Add filter"), `Field`, `Select` with groups and typeahead (approved for B3; E2), `Checkbox`, `SegmentedControl`, `Banner` (info, compact), `Skeleton`, `Tooltip`, `ActionButton` [05 §10; 06 §8]. No new component.
- Icons [05 §9]: `plus`, `x`, `octagon-alert`, `triangle-alert`, the filled dot (Minor).
- **Code home**, feature `worklist` [06 §2.2], **proposed** for 06 Q20 (O15-Q5): `components/issue-filter-chips.tsx` (the chips and "Add filter"), `issue-filters-drawer.tsx`, `filter-field-group.tsx`, `filter-field-band.tsx`, `filter-field-severity.tsx`, `filter-field-kpi.tsx`, `filter-field-cause.tsx`, `filter-field-period.tsx`; `schemas/issue-filters-schema.ts` (Zod with React Hook Form for the draft [06 §10]); `hooks/use-issue-filters.ts` (the shared parsers); `services/filter-options-service.ts` (`.mock.ts`, `.http.ts`) for the bands, and for groups, KPIs and causes until "Shared lists" homes them; `store/filter-options-store.ts` in the workspace's registry [06 §6.3]. D2 places the chips in its toolbar; D6's route places them in a slot of D6's controls row, as E6's route places `reports`' buttons in its header [E6 §5], so `network` imports nothing from `worklist` (P39). Copy in `worklist` [06 §12].

## 6. Data

O15 reads only the lists of values; the filtered reads are the openers' own: D2's `GET /issues` [D2 §6], D6's heatmap and sites reads, whose `days=` the period sets [D6 §6]. Paths sit under `/v1/workspaces/{workspaceId}`. Each list is read once per visit and kept in the store (**inferred**); the drawer opens with what is held and fills each field as its list arrives.

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Group options | `{ id, kind, name, cell_count }[]` | cells | "North cluster", under "Clusters" | `GET …/groups` (**inferred**: no source endpoint lists groups [04 §9.3]; as E2 §6) | `features/worklist/mocks/groups.fixtures.ts` · `groupsFixtures.list` (E2's "North cluster", "South cluster", "Central"), `.none` |
| Band options | `string[]` | — | "n78" | `GET …/bands` (**inferred**: the distinct bands of the workspace's cells, `net.cell.band` [DID · Table catalogue]; no source endpoint) | `bands.fixtures.ts` · `bandsFixtures.north` ("n78" [mock-api]; "n41" and "n28" **proposed**), `.none` |
| Severity | enum `critical`, `major`, `minor` | — | icon and word | fixed [DID · Analysis: `severity`] | — |
| KPI options | `{ slot, code, name, unit }[]`, retired KPIs left out | — | "PSCell change success · %" | `GET …/kpis` [DID · Endpoints] | `kpis.fixtures.ts` · `kpisFixtures.catalogue` (the seven of the mock-api skill) |
| Cause options | `{ families: [{ code, label, causes: [{ code, label }] }] }` | — | family heading "Transport"; cause "X2 link degraded" | `GET …/causes` (**inferred**, as J13 §6) | `causes.fixtures.ts` · `causesFixtures.exportCauses` (J13's three), `.wider` (O8's), `.empty` |
| Period | `7d`, `14d`, `28d`; `14d` by default, left out of the address | days | "7 days" | sets D6's `days=` (**inferred**) | **proposed** values (O15-Q2) |
| Current filters | the six parameters, parsed | — | the chips; the drawer's starting values | nuqs [06 §10] | the openers' fixtures: D2's `worklist17Nov`, D6's `heatmapGroups14d` |
| Day | `YYYY-MM-DD` | — | "The map shows 17 Nov." | D6's `to` [D6 §6] | `heatmapGroups14d` |
| Me | capabilities | — | "Add filter" enabled or not | `GET /v1/me` | `lib/session/mocks/me.fixtures.ts` · `meFixtures.engineer`, `.viewer` |
| Error | `AppError` | seconds | section 8 | problem+json [06 §6.2] | `lib/mock/problem.fixtures.ts` · `problemFixtures.timeout`, `.rateLimited` |

Scenarios [06 §7]: default; empty (`groupsFixtures.none`, `bandsFixtures.none`, `causesFixtures.empty`); error (503 on a list, through a per-feature override); slow; no permission (on the opener). Partial and stale show on the opener.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Open | "Add filter"; a chip's label | The drawer opens holding the current filters | `issues.read` | none | Focus moves to the first field, or to that filter's field | Disabled with its reason without `issues.read` |
| Change a field | A Select, a checkbox, a segment | Changes the draft only | — | none | — | — |
| Apply filters | "Apply filters" | Writes the six parameters in one step, one history entry, and drops the page cursor; O15 closes | `issues.read` | none | The opener reloads from page 1; announced "{count, plural, =0 {Filters cleared} one {1 filter applied} other {# filters applied}}"; focus returns to the trigger, or to "Add filter" when its chip has gone | The opener's error state; the address keeps what was applied |
| Clear all | "Clear all" | Empties the draft; "Apply filters" then removes every filter | — | none | The fields empty; focus stays | — |
| Cancel, close | "Cancel", the close button, Escape, a press on the scrim | The draft is dropped | — | none: a draft of filters is quick to redo (inferred) | Focus returns to the trigger | — |
| Remove a filter | A chip's remove button | Drops that parameter at once, without O15; page 1 [D2 §7] | `issues.read` | none | Focus moves to the next chip, else "Add filter" [D2 §7] | — |
| Retry a list | "Retry" under a field | Reads that list again | `issues.read` | none | The field fills | The line stays |

## 8. States

| State | When | Exact copy |
| --- | --- | --- |
| Default | The lists load | Section 4: "Filters", the page's line, "Group" and "All groups", "Band", "Severity", "Critical", "Major", "Minor", "KPI" and "Any KPI", "Likely cause", "Period", "7 days", "14 days", "28 days", the period's help, "Clear all", "Cancel", "Apply filters"; the close button "Close the filters" |
| Loading a list | A list is not held yet | In that field: a 40-high block for a Select, three 24-high rows for a fieldset; `aria-busy="true"` on the field |
| List error | A list fails | Under its field: "Couldn't load the groups.", "Couldn't load the bands.", "Couldn't load the KPIs." or "Couldn't load the causes.", with tertiary sm "Retry"; the other fields work |
| List empty | A list is empty | "No groups yet. A workspace admin adds them with the site and group upload in Data sources." [E2 §8]; "No bands yet. They arrive with the sites and cells import." [02 · P27]; "No causes yet." [J13 §8] |
| Rate limited | 429 on a list | Under its field: "Too many requests. Try again in {seconds} seconds."; Retry waits until then |
| Unknown value | A value in the address matches no option: another workspace's link, a retired KPI | On the opener, above the chips, an info compact banner: "Some filters in the address no longer apply, so they were left out." The value leaves the address in place, with no history entry (**inferred**) |
| Nothing matches | The opener's read returns nothing | The opener's copy: "No issues match these filters" [D2 §8]; "No cells match these filters" [D6 §8] |
| No permission | No `issues.read` | "Add filter" and the chips' labels disabled with "Needs the {roles} role." from `required_roles` [06 §8] |
| Success | Applied | Section 7's announcement; the chips change |
| Not applicable | Partial, Stale, Waiting for approval, Offline, Validation | Marks show on the opener; every value comes from a list, so none can be wrong; a lost connection is an error [06 §9] |

## 9. Overlays and emails

- O15 opens nothing over itself and sends no email. M5 opens D2 with `?group=` in V1, which shows as the chip "Group: {name}" [06b · Emails; D2 §3].
- No live updates: the lists change only with an import or a new KPI, and a reopened visit reads them again (inferred).

## 10. Responsive behaviour

| Width | Form |
| --- | --- |
| Wide, 1600 and up | As desktop: an overlay keeps its size, and follows its trigger or edge (P156) |
| Desktop, 1280 and up | The chips on the toolbar's row; O15 the 480 drawer at the inline end over the scrim |
| Laptop, 1024 to 1279 | The same |
| Tablet, 768 to 1023 | The same drawer, over 63 to 47 % of the width; on D2 the chips wrap under the search [D2 §10]; checkboxes, segments and buttons take a 44 hit area on coarse pointers [02 · DS5] |
| Phone, under 768 | The chips wrap at full width under D2's search, or under D6's stacked controls; "Add filter" stays last. O15 is the Glass board's phone sheet: `glass rounded-t-sheet border-t border-glass-line`, full width, padding 8 × 12 × 16, the handle (`w-sheet-handle h-sheet-handle-h`) centred, the head row `h-sheet-head`; at most the viewport less the phone top bar (`max-h-[calc(100dvh-var(--spacing-topbar-phone))]`); the body scrolls; the foot sticks with "Clear all" (tertiary) over "Apply filters" (primary block); "Cancel" goes, the close button stays. Controls 44 high |

At 390 the bands wrap three to a row and each family's causes stack.

## 11. Motion

| What | When | Motion | Reduced motion |
| --- | --- | --- | --- |
| Drawer | Open, close | Slides from the inline end, `--dur-panel`, `ease-enter` in and `ease-exit` out; the scrim fades (inferred: 05 §8 gives `--dur-panel` to drawers) | Fade |
| Sheet | Open, close | Slides up and down, as the drawer | Fade |
| Chips | Added, removed | Without motion | The same |
| Checkboxes, segments, buttons | Hover, press | Colour at `--dur-fast` | The same |
| Skeleton | Loading | The pulse, 1.6 s | Still |

## 12. Accessibility

- **Role.** Radix Dialog shaped as a drawer: `role="dialog"`, `aria-modal="true"`, named "Filters" and described by its line. Tab stays inside; Escape closes; a drawer that slides from the inline end mirrors right to left [DID · Localisation].
- **Fields.** Checkbox groups are `fieldset`s with `legend`s; severity icons are `aria-hidden`, the word is read. Selects are named "Group" and "KPI". The period is a `role="group"` named "Period", each segment `aria-pressed`.
- **Chips.** The label is a button named "Change the {filter} filter: {values}"; the remove button "Remove the {filter} filter"; "Add filter" has `aria-haspopup="dialog"`.
- **Focus.** It never hides under the sticky foot: the body's scroll padding matches the foot's height [DID · Accessibility; WCAG 2.4.11].
- **Live region.** The opener's polite region announces section 7's messages.
- **Contrast and surfaces.** AA in both themes; Mist on glass at 5.2:1 [05 §7]; the drawer and sheet turn solid with reduced transparency or solid surfaces (P43).

## 13. Acceptance criteria, tests and open questions

| # | Criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | With `web_workspace` off there is no O15, since D2 and D6 are A9 | "O15 does not exist with the flag off" |
| 2 | "Add filter" opens the drawer holding the current filters, focus on the first field | "O15 opens with the current filters" |
| 3 | A chip's label opens O15 at that filter's field | "O15 opens at a chip's filter" |
| 4 | D2 shows group, band, severity, KPI and cause; D6 shows band, severity, KPI, cause and period | "O15 shows each page's fields" |
| 5 | Apply writes the parameters as comma lists, one history entry, page 1; Back restores the previous filters | Playwright: "O15 keeps the filters in the address" |
| 6 | Cancel, Escape and the scrim leave the address unchanged | "O15 drops a draft on cancel" |
| 7 | "Clear all" then "Apply filters" removes every filter and announces it | "O15 clears every filter" |
| 8 | A chip's remove button drops one filter without O15 and moves focus | "O15 removes one filter from its chip" |
| 9 | A list's loading, error, empty and rate-limited forms show in its field only | "O15 shows each list's state" |
| 10 | An unknown value in the address is dropped with the info banner | "O15 drops filters that no longer apply" |
| 11 | On D6 the period sets the heatmap's days; the map keeps the latest day | Playwright: "O15 sets the heatmap's period on D6" |
| 12 | Under 768 O15 is a sheet with a sticky foot, and the chips wrap | Playwright: "O15 is a sheet on a phone" |
| 13 | No serious or critical axe violation in both themes at 1440, 1024, 768 and 390, over D2 and D6 | Playwright: "O15 passes accessibility checks in both themes" |

**Before the V1 build:**

- **O15-Q1 (user) · The form.** Options: (a) one drawer holding every field, with one "Apply filters" (this spec); (b) "Add filter" opens a menu of filters, then one value panel per filter. Recommendation: (a): lists of values and long cause lists fit, and one apply reloads the page once.
- **O15-Q2 (user) · The period.** No source gives its values. Options: (a) 7, 14 and 28 days, 14 by default, on D6 only; (b) a date range. Recommendation: (a): 14 as D1's heatmap draws [board d1-home], 28 as the baseline's window [DID · Rollups and baselines].
- **O15-Q3 (user) · A state filter** (D2-Q11). The worklist wireframe has a "New only" chip [DID · Worklist wireframe]; the inventory's O15 lists none. Options: (a) leave it out until approved [02 · N8]; (b) add `?state=` with "New", "Assigned", "Watching". Recommendation: (a).
- **O15-Q4 (user) · Fields per page** (section 3's table): D2 without the period, D6 without the group. Recommendation: accept.
**Settled by ADR 0010 (20 Nov 2026):**

- **O15-Q5 · ADR 0010 (06 Q20, 02b §1):** (a); O15 lives in `worklist`, mounted by D6's route from one public entry; the lists of groups, KPIs, causes and bands come from the one read-only reader in `lib/reference`.
- **O15-Q6 (architect) · Lists in the reads.** No source endpoint lists bands; `/issues`, the heatmap and the sites reads must take comma lists for band, severity and cause, and one group and one KPI. Recommendation: a `/bands` read beside `/groups`, and lists as comma-separated values.

**For a later step:**

- **O15-Q7 · Contract (step 2.5):** the lists' reads; list parameters; whether an unknown value answers 422 or is ignored.
- **O15-Q8 · The V2 anomaly filter** under `anomaly_detection` (D2-Q7).
- **O15-Q9 · One group and one KPI** at a time; several only if a page asks.

**Answers to other specs:** D2-Q11: the period does not apply on D2, where the Day control stands in; no state filter unless O15-Q3 adds one.

**Built in batch 3.8** (7 Dec 2026), on mock data behind its flag:

- Choices made while building and points still open: [notes](../reviews/3.8/notes.md); the endpoints: [contract](../reviews/3.8/contract.md).
- Decisions that wait for approval: P261 to P269 (02c §21).
