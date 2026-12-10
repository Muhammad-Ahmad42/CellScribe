# D9 · Changes

Step 1C · 19 Nov 2026. Sources in brackets use the tags of 06, line 5. **Inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | D9 · Changes |
| Route | `/w/[workspaceId]/changes`, route group `(app)`, inside the app frame (C1) [06b · D9]. Query: `?verdict=` for the verdict chips (**proposed**, Q3) |
| Release | V1, flag `changes` [06b · Flags]. With the flag off the route is Page not found (A9) and the rail item is hidden [06 §8]. The field-results line in the side card needs `field` (V1) |
| Label | confirmed [INV · D9; PLAN · Functionality map, Fix verification]. A change stands on its own, with no case [02 · P8]. The form's place on the page is **proposed** (Q1); the list and write endpoints are **inferred** [04 · 9.3] |
| Can see it | `changes.read`: Readers, that is Workspace admin, Manager, Reviewer, Engineer and Viewer [07b · 4] |
| Can act on it | Register a change: `changes.register`, Engineer [07b · 4]. Open a change (D10): `changes.read`. Open the change email (F3): `agent_runs.read`, Readers [06b · F3]. Filter: anyone who can see it |

## 2. Reference

Not designed. It follows "List and queue · E7 Approvals" in its table form [patterns · E7]: board `reference/extracted/boards/e7-approvals--waiting-for-others.html`, screenshots `reference/screenshots/e7-approvals--midnight--waiting-for-others.png` and `reference/screenshots/e7-approvals--daylight--waiting-for-others.png`.

- E7's "row of filter chips with counts" carries the verdicts; the side card "How a change is judged" takes the place of "Who approves what", with RuleRows and an info banner [patterns · E7; 05 §10.1].
- The register form follows the Inputs board: labels above, help and errors below, nothing typed lost; "Find a cell" with its search icon; the long-text field with its counter [board inputs].
- Pills follow 05 §3.3 (Passed, Failed, Not enough data); rows become cards on phones as the Tables board draws them [board tables]. The sibling pages D13 and D14 in the same feature use the same forms [D13, D14 specs].

## 3. Purpose, entry points and exits

List the registered changes, from the change email or the workspace, with what changed, where, when, the verification window and the verdict state, and register a new one, so every change gets a before-and-after verdict [INV · D9; PLAN · Functionality map, Fix verification].

- **Two ways in.** The agent registers a change from the "Change completed" email with its `register_change` tool [PLAN · What it handles; ARCH · Tool catalogue]; in the MVP that email goes to a person, and in V1 the agent registers it [02 · N2; 07 §10]. An engineer registers one here [PLAN · Validating a change, step 1].
- **What follows.** CellScribe fixes the before window, the same hours over the 7 days before the change; with the field app it proposes test points around the cells; after the window it gives one verdict: pass, fail or not enough data [DID · Change validation; Workflow].
- CellScribe changes nothing on the network: it records a change made elsewhere and judges it (as D14's banner says).
- **Entry points.** The rail's Changes item [06b · Rail areas]; D10's crumb; the address typed.
- **Exits.** A change's summary opens D10 [06b · D10]; after registering, D10 opens for the new change; the "change email" link opens F3 [06b · F3].
- **Frame.** Current rail area: Changes.

## 4. Layout

Inside C1; main as the shell gives it, at most 1180 wide, padding 24 × 28 × 40, regions 20 apart [patterns · shell; 05 §6.1].

1. **Page header**, plain (as E7): the title, a Mist line; "Register a change" (primary) at the end [patterns · Page header]. While the form is open the header button is hidden, so the form's button is the one primary [components · Button].
2. **Body:** a row that wraps, gap 20, aligned to the top [patterns · E7].
   - **List column**, `flex: 2 1 600px`, a stack with gap 16:
     - **Register form** (when open): a Card, padding 18 × 20, gap 16. Fields in order: What changed; Cells; Date, Time and Window on one row that wraps (each `flex: 1 1 160px`); Rollback plan (Textarea with its counter); Change reference (half width); KPI it should improve (Select, Q2). Actions at the end: "Cancel" (tertiary), then "Register change" (primary).
     - **Verdict chips**: a row that wraps, gap 8: All, Waiting, Passed, Failed, Not enough data, each with its count (`?verdict=`).
     - **Changes table** in a card frame (`overflow-hidden`): columns Change, Cells, Done, Window, Verdict. Sorted by Done, newest first, the one sorted column, fixed. Sticky header; 48-high rows; Change takes what is left and truncates with a tooltip [MP 7]. Footer: a Mist count and "Show more".
   - **Side card** `aside`, `flex: 1 1 300px`, padding 18 × 20, gap 10: the title and a Mist line; five RuleRows; a compact info Banner; a Mist line at the foot.

## 5. Components

- **Kit.** PageHeader, Card, Chip, Table (with VisuallyHidden for its caption), Pill (neutral, success, critical, outline), Button (primary, tertiary, tertiary small), Link, Field, Input (text, number, and the native date and time types, as P44 keeps native controls), Textarea, Select, RuleRow, Banner (info, critical; compact), Toast, Tooltip, Skeleton, LoadingState, EmptyState, ErrorState, `ActionButton`, `Gate` [components; 05 §10; 06 §8].
- **Proposed: CellPicker** (`components/ui`):
  - Purpose: choose one or more cells by name. A search Input with the search icon ("Find a cell" [board inputs]), a listbox of matches from `GET /cells?q=` drawn as the Select's menu, and the chosen cells as removable Chips under the input, as the board's "Active filters" [board inputs].
  - Variants: `multiple` (D9). E2, O10 and K13 may need it, with a `single` variant if their specs ask.
  - States: idle; searching (one skeleton row in the list); no match; error with Retry; disabled; invalid (`aria-invalid`, the Field's message).
  - Extends the Inputs board. It joins the kit gallery (step 2.3) before D9 uses it.
- **Code home.** Feature `changes` [06 §2.2], beside D13 and D14: `components/changes-table.tsx`, `components/change-row-card.tsx` (phones), `components/change-verdict-pill.tsx` (shared with D10 inside the feature), `components/verdict-chips.tsx`, `components/register-change-form.tsx`, `components/change-judging-card.tsx`, `services/changes-service.ts` (`.mock.ts`, `.http.ts`), `store/changes-store.ts` in the workspace's store registry [06 §6.3], `hooks/use-changes.ts`, `hooks/use-register-change.ts`, `schemas/register-change.ts` (Zod). Copy in `changes`.

## 6. Data

The list comes from `GET /v1/workspaces/{workspaceId}/changes?verdict=&limit=50&cursor=` (**inferred**: the source registers a change only under a case, `POST /cases/{id}/changes`, which P8 removes [04 · 9.1, 9.3]). Fixtures: `features/changes/mocks/changes.fixtures.ts` · `changesNorth`, four named rows and 56 from faker on a fixed seed. The named rows' texts are **proposed**; their numbers and days are the sources' where noted, and D10 uses the same rows.

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Summary | string | — | the row's link, truncated with a tooltip | `data[].summary` [DID · Workflow, `workflow.change.summary`, "e.g. 'tilt change on 12 cells'"] | `changesNorth`: "X2 link repaired on ring R-12", "Tilt +2° on NR_0291_3" [PLAN · Worked examples, "tilt +2°"], "Handover offset on NR_0614_3", "Antenna swap on NR_0533_1" |
| Change reference | string or null | — | first in the Mist line, such as "CR-2291" | `data[].ticket_ref` [DID · Workflow] | `changesNorth` |
| Cells | count; array `{ id, name }` | cells | one cell: its name; more: "{count} cells", the tooltip listing up to 10 names and "and {n} more" | `data[].cell_count`, `data[].cells` (`cell_ids` [DID · Workflow]; the names **inferred**) | `changesNorth`: 23 cells on ring R-12, NR_0412_2 first [board E6]; faker fills the rest, and the seeded cells include NR_0412_1 to NR_0412_3 and NR_0174_1 to NR_0174_3, which the field visits K13 and K3 use |
| Planned, status | `planned_at` RFC 3339, UTC; `status` enum `planned`, `done`, `cancelled` | — | "Planned for 20 Nov 2026 · 07:00" with a neutral Pill "Planned", or "Cancelled" (outline); a done change shows the Done line below | `data[].planned_at`, `data[].status` (ADR 0010 · K7-Q3, P128: `workflow.change` gains them, a deviation from the source's DDL, D9 of 02 §10) | `changesNorth` (all `done`); `changePlanned` (**proposed**) |
| Done | RFC 3339, UTC, or null | — | "18 Nov 2026 · 07:00" in the workspace zone, named in the header line [05 §4.3]; "—" with "Not done yet" while planned or cancelled | `data[].done_at` [DID · Workflow]; set only when `status` is `done` | `changesNorth`: 2026-11-18T04:00:00Z |
| Window | integer, default 3; RFC 3339 | days | "3 days" and the Mist line "to 21 Nov · 07:00" | `data[].window_days` [DID · Workflow]; `data[].after_window_end` (**inferred**: computed by the API) | `changesNorth` |
| Verdict state | enum `waiting_for_window`, `checking`, `pass`, `fail`, `not_enough_data` | — | the pill (section 8) | `data[].verdict_state`. The last three are the verification's verdict [DID · Workflow]; the first two are **inferred**: no verification exists before the window closes, and a job computes it | `changesNorth` (one of each but `checking`); `changeChecking` |
| Accepted | `{ by, at }` or null | — | Mist "Accepted" or "Not accepted yet" under a decided verdict | `data[].accepted` (**inferred**, from D10's accept action [INV · D10]) | `changesNorth` |
| Origin | enum `email`, `workspace`; `email_id`; `registered_by` (display name); `registered_at` | — | "CR-2291 · from the change email", or "By {name}" | `data[].origin`, `.email_id`, `.registered_by`, `.registered_at` (**inferred**: the inventory names both origins [INV · D9]; no column holds them, Q7) | `changesNorth` (the R-12 repair from the email) |
| Counts | per verdict chip | changes | "All 60", "Passed 21" | `counts` (**inferred**) | `changesNorth` |
| Totals and paging | `total`; `next_cursor` | changes | "Showing {shown} of {total} changes"; "Show more"; 50 a page [DID · Conventions] | `total`, `next_cursor` | `changesNorth` (60) |
| Cell search | array `{ id, name, site }` | — | the CellPicker's list, ten at most | `GET /v1/workspaces/{workspaceId}/cells?q=&limit=10` [DID · Endpoints, Network: "Search"] | `features/changes/mocks/cells.fixtures.ts` · `cellSearchNr04` ("NR_04" [board inputs] → NR_0412_2, NR_0412_1, NR_0413_3, NR_0415_1 [board E6]) |
| KPI catalogue | array `{ code, name, unit }` | — | the optional KPI select (Q2) | `GET /v1/workspaces/{workspaceId}/kpis` [DID · Endpoints, KPIs] | `features/changes/mocks/kpis.fixtures.ts` · `kpisNorth` (the export's KPIs [boards D4, E6]) |
| Workspace time zone | IANA zone | — | named in the header line and the form's help | `GET /v1/me` → `workspaces[].time_zone` [0009 · /v1/me] | `lib/session/mocks/me.fixtures.ts` · `meFixtures.engineer` ("Asia/Riyadh", as B5) |
| Capabilities | `Capability[]` | — | gates the register button and the email link | `GET /v1/me` → `workspaces[].capabilities` | `meFixtures.engineer`; `meFixtures.viewer` |

**Write.** `POST /v1/workspaces/{workspaceId}/changes` with an `Idempotency-Key` [DID · Conventions] (**inferred** path). Body, from the DDL: `summary`, `cell_ids`, `status` (`done`, or `planned` for a change ahead of time), `done_at` when done or `planned_at` when planned (UTC, from the date and time read in the workspace zone; `done_at` is set only when done), `window_days`, `rollback`, `ticket_ref`; and `target_kpi` if Q2 is (a). Answer: 201 with the change. Fixtures `registerChangeRequest`, `registerChangeCreated`, `registerChangeUnknownCell` (422 with `errors[]` on `/cell_ids/0`).

Scenarios [06 §7, §13]: default `changesNorth`; empty `changesEmpty`; slow; error (503); no permission (403). Feature scenario `changesNoneMatch` (a chip with no row). Partial does not apply: a change row holds no measured data.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Open the form (the inventory's "Register a change") | Primary "Register a change" in the header, or the empty state's button | The form opens at the top of the list column; focus moves to "What changed"; a kept draft fills it [06 §5; P35] | `changes.register` | none | The form shows | Disabled with its reason when missing [06 §8] |
| Register change | Primary "Register change" in the form | Zod checks the fields; then `POST /changes` with an `Idempotency-Key` made once per press and reused on its retries [06 §6.4]; D10 opens for the new change; the draft is cleared | `changes.register` | none: it records a change made elsewhere and sends nothing (neither O6 nor O13) | Toast "Change registered · {summary}"; D10 shows its windows | Messages under the fields (Zod, or 400 and 422 `errors[]`), input kept; 5xx, time-out or network: the form's critical banner (section 8); 429: alert toast with the wait |
| Cancel | Tertiary "Cancel" | Closes the form and clears its draft; with typed input, the shared unsaved-changes guard asks first [06 §10] | anyone | the guard, only with typed input | The form closes; focus returns to "Register a change" | — |
| Filter by verdict | A chip | Sets `?verdict=` (left out for All); reloads page 1 | anyone who can see it | none | The table shows the matches; the live region says "{count} changes" | The table's error state |
| Open a change (the inventory's "Open its verification") | The summary link | Opens D10 [06b · D10] | `changes.read` | none | D10 opens | — |
| Open the change email | "change email" in the Mist line | Opens F3 for that email [06b · F3] | `agent_runs.read` | none | F3 opens | Plain text, not a link, without the capability |
| Show more | Tertiary small "Show more" in the footer | Loads the next page with the cursor | anyone | none | Rows added below; focus stays; the live region says "{count} more changes loaded" | An inline row: "Couldn't load more changes." with "Retry" |

A disabled action stays focusable (`aria-disabled`) and shows its reason on hover and focus, from `required_roles` [06 §8; 0009 · C13].

## 8. States

| State | When | Exact copy |
| --- | --- | --- |
| Default | changes loaded (default scenario) | Title "Changes". Line "Registered changes and their before-and-after verdicts. Times in {zone}." Button "Register a change". Chips "All {n}", "Waiting {n}", "Passed {n}", "Failed {n}", "Not enough data {n}". Caption, for screen readers: "Registered changes". Headers "Change", "Cells", "Done", "Window", "Verdict". Mist line under a summary: "{ref} · from the change email" or "{ref} · by {name}" (without a reference: "From the change email", "By {name}"). Footer "Showing {shown} of {total} changes" · "Show more" |
| Verdict pills | per row | Waiting for the window: neutral pill with the clock, "Waiting for the window", Mist "Judged {day} · {time}". Checking: neutral pill with an hourglass (**proposed** icon), "Checking". Passed: success pill with the circle and check, "Passed". Failed: critical pill with the circle and cross, "Failed". Not enough data: outline pill with the dashed circle, "Not enough data" [05 §3.3]. Under a decided verdict, Mist "Accepted" or "Not accepted yet" |
| Side card | always | Title "How a change is judged"; Mist "The same rules for every change, from the email or this page." RuleRows: "Before" · "The same hours, 7 days before"; "After" · "3 days, unless set"; "Rates" · "Ratio of sums, two-proportion test"; "Levels" · "Mann–Whitney test on hourly values"; "Too few samples" · "Not enough data" [DID · Before-and-after statistics]. Banner "**Pass** when the KPI it should improve improves or holds, and no guard KPI worsens beyond its tolerance." With `field`, a second line: "Field results at the same points join the verdict." Foot: "CellScribe changes nothing on the network. It judges changes made elsewhere." |
| Form | open | Title "Register a change"; Mist "CellScribe judges it after the window, against the same hours over the 7 days before." Fields, label then help: "What changed" (placeholder "For example, Tilt +2° on NR_0291_3") · "A few words, as in the change request."; "Cells" (placeholder "Find a cell") · "Add every cell the change touched."; "Date" and "Time" · "When the change was made, or will be made, in {zone}."; "Window" with the suffix "days" · "Days after the change before CellScribe judges it."; "Rollback plan (optional)" · "How to undo the change if it fails. It shows with a failed verdict." and the counter "{n} of 2,000 characters"; "Change reference (optional)" (placeholder "For example, CR-2291") · "The change request or ticket number."; "KPI it should improve (optional)", first option "None" · "Without one, the change passes when no guard KPI worsens beyond its tolerance." Buttons "Cancel", "Register change". With `field`, a Mist line under the buttons: "With the field app, CellScribe proposes test points around these cells." |
| Validation | a check fails | Under the field, critical icon and: "Say what changed."; "Keep it to 200 characters."; "Add at least one cell."; from a 422: "No cell called {name} in this workspace."; "Enter the date of the change."; "Enter the time of the change, such as 14:00."; "Enter a whole number of days from 1 to 30."; "Keep the plan to 2,000 characters."; "Keep the reference to 60 characters." Focus moves to the first field in error; nothing typed is lost [INV · States] |
| CellPicker | while choosing | Searching: one skeleton row. No match: "No cell matches "{query}"." Error: "Couldn't search the cells." with "Retry". A chosen cell's remove button: "Remove {cellName}" |
| Register failed | 5xx, time-out or network on the write | Critical banner at the top of the form: "**Couldn't register the change.** {cause line} Nothing was lost, and your entries are kept." (06 §9), such as "The request timed out." "Register change" can be pressed again |
| Loading | first load (slow scenario) | The chips and eight table rows in skeleton, 48 high; the side card's copy stays; `aria-busy="true"` on the table |
| Empty | no change yet (empty scenario) | In the table card, the Cards board's form [02 · P12]: "No changes registered yet" · "Register a change here, or send the change email to the workspace mailbox. CellScribe judges each one after its window." · small secondary "Register a change" (hidden without `changes.register`) |
| Empty, filtered | a chip matches nothing (`changesNoneMatch`) | "No changes with this verdict" · "Pick another verdict, or show them all." · small secondary "Show all changes" |
| Error | the list fails (error scenario) | In the table card: critical icon and "Couldn't load the changes" · the shared cause line and "Nothing was lost." (06 §9) · "Reference {traceId}" when there is one · "Retry". The side card keeps working |
| No permission | no `changes.read`, or 403 on the list (no-permission scenario) | Access denied (A8) in place. Without `changes.register` the header button is disabled with its reason, such as "Engineers register changes" from `required_roles` |
| Success | the change registered | The toast, then D10 for the new change |
| Rate limited | 429 | On the list: the error state with "Too many requests. Try again in {seconds} seconds."; on the write: an alert toast with the same line |

Partial data, Not enough data as a page state, Stale, Waiting for approval and Offline do not apply: a row's verdict pill carries "Not enough data", rows hold no data age, and a registered change waits for no approval [PLAN · What it handles, "Sent automatically, internal only"].

## 9. Overlays and emails

- No overlay of its own: the form sits in the page (Q1). The shared unsaved-changes guard runs when the open form holds input [06 §10]. O14 Session ending at the root keeps the typed draft (P35); the frame's O1 to O4 (C1) [06 §4].
- O4's help for this page: "Register a change here, or send the change email to the workspace mailbox. CellScribe compares the same hours before and after the change, then gives one verdict."
- No email from this page. A change registered from the change email gets its verdict as the agent's reply in that thread, after the window, internal only (M6) [PLAN · What it handles; 06b · M6]; the M6 spec covers it.
- Live updates: the store reloads on mount, keeping old data on screen, and when the events store reports a new change or a finished verification; the event names are fixed with the contract (Q6) [06 §6.5].

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The columns that hold lists, tables, charts and grids take the room; side columns, forms, menus and dialogs keep their desktop width |
| Desktop, 1280 and up | The list column and the side card side by side (they need 920). Date, Time and Window share one row of the form |
| Laptop, 1024 to 1279 | The icon rail; at 1024 the side card wraps under the list |
| Tablet, 768 to 1023 | The menu sheet; padding 24 [02 · DS4]; the table scrolls inside its frame [05 §6.2]; the side card under it; targets 44 for coarse pointers [02 · DS5] |
| Phone, under 768 | The bottom bar; padding 16. The header button sits under the line at full width. The form is one column, its two buttons full width, "Register change" first. Chips wrap. Rows become cards [board tables]: the summary link and the verdict pill; "{cells} · done {day} · {time}"; "Window {n} days · to {day}"; the origin line |

## 11. Motion

- The page-change preset (fade, 8 px rise, `--dur-panel`) from the workspace layout [06 §4]; reduced motion: fade.
- The form card fades in and out over `--dur-menu`, as D12's add panel; reduced motion: it appears and goes at once.
- The CellPicker's list fades over `--dur-menu`; reduced motion: instant. Chips change colour at `--dur-fast`.
- Toasts slide in and out over `--dur-panel`; reduced motion: fade. New rows appear without motion; no list stagger [02 · P42]. Skeletons pulse, still under reduced motion.

## 12. Accessibility

- `main` holds an `h1` "Changes". The chips are a group labelled "Verdict", each with `aria-pressed`.
- The form is a `form` named "Register a change". Every field has its label; help and errors are linked with `aria-describedby`; optional fields say so in the label. On a failed submit, focus moves to the first field in error and its message is announced (`role="alert"`).
- The CellPicker is a combobox: the input has `role="combobox"` with `aria-expanded` and `aria-controls` its listbox; arrows move through the matches, Enter adds one, Escape closes the list, Backspace in an empty input removes the last chip. The chips are a list labelled "Chosen cells", and the live region says "{cellName} added" or "removed".
- The native date and time inputs keep their own keyboard use; the help line names the zone.
- The table has its caption and `th` with `scope="col"`; truncation is visual only, so screen readers read the whole summary, and the tooltip also opens on focus. Each verdict is a pill with an icon and a word [MP 6.11].
- Keyboard order: "Register a change" (or the form), the chips, the table's links, "Show more", the side card.
- `--focus-ring` on every control; AA in Midnight and Daylight; the cards turn solid under reduced transparency or solid surfaces (P43).

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | With `changes` off the route is A9 and the rail item is hidden | "D9 is not found with the flag off" |
| 2 | Changes show newest first with the five columns, times in the workspace zone, which the header names | "D9 lists registered changes" |
| 3 | Each verdict state shows its pill, icon and word, and a decided one says whether it was accepted | "D9 shows a pill for every verdict state" |
| 4 | A chip sets `?verdict=` with its count; opening that address shows the same list | "D9 filters changes by verdict through the address" |
| 5 | A valid form posts once with an idempotency key, then opens D10 with the toast | Playwright: "D9 registers a change and opens its verification" |
| 6 | Each failed check shows its message under the field and keeps the input; a 422 on a cell lands on Cells | "D9 shows validation messages under the fields" |
| 7 | Without `changes.register` the header button is disabled, focusable, with its reason | "D9 explains the disabled register button" |
| 8 | A change from the email says so and links F3 when `agent_runs.read` is held | "D9 links a change to its email" |
| 9 | Leaving with typed input raises the guard; the draft survives a move to another page (P35) | Playwright: "D9 keeps a half-typed change" |
| 10 | Empty, filtered empty, error, no-permission and rate-limited states show their copy | "D9 shows its states" |
| 11 | Under 768 rows become cards and the form is one column | Playwright: "D9 shows cards on a phone" |
| 12 | No serious or critical axe violation in both themes at 1440, 1024 and 390, with the form open and closed | Playwright: "D9 passes accessibility checks in both themes" |

**Before the V1 build:**

- **Q1 · Where the form opens.** No source gives "Register a change" a screen or an overlay. Options: (a) a form card on D9, as here; (b) a new overlay; (c) a new page, `/changes/new`. Recommendation: (a): no new screen or overlay, so the inventory's counts hold.
- **Q2 · The KPI a change should improve.** The pass rule names a "targeted KPI" and "guard KPIs" with tolerances [DID · Before-and-after statistics], but the change record holds no KPI [DID · Workflow] and the flow's form asks for none [DID · Change validation, step 1]. Options: (a) an optional "KPI it should improve" field (**proposed**); (b) no field, every KPI a guard; (c) the KPI of an issue the change answers, which needs a link P8 removed. Recommendation: (a). Which KPIs guard, and their tolerances, need a senior RF engineer (backlog B14).
- **Q3 · Verdict chips.** E7's chip row, with `?verdict=` (**proposed**). Recommendation: accept; hundreds of changes a month make the filter worth it [DID · Table catalogue].
- **Q4 · Field rules (proposed).** What changed 1 to 200 characters; window 1 to 30 days, 3 by default [DID · Workflow]; rollback plan up to 2,000 characters; reference up to 60; the date may be in the future, for a change planned ahead [DID · Change validation, step 3]. Recommendation: accept.
- **Q5 · Editing or withdrawing a change.** The inventory gives no such action, so a wrong entry is judged as typed. Options: (a) none in V1; (b) edit until the window closes. Recommendation: (a), revisited with the first pilot.
- **ADR 0010 (P128, V1):** `workflow.change` gains `planned_at` and `status` (`planned`, `done`, `cancelled`); `done_at` is set only when done. Settled; the register form's "planned ahead" copy and the Planned filter chip are not specified by it and stay for the contract step.
- **Q6 (architect) · Endpoints and events.** `GET` and `POST /changes` and `GET /changes/{id}` are **inferred**: P8 removes `POST /cases/{id}/changes`, the source's only way to register one [04 · 9.1]. The stream needs a change-created event and `verification.completed`, which the webhooks name [DID · Webhooks] and 07 §8 does not list. Fixed with the contract at step 2.5.
- **Q7 (architect) · Columns.** `workflow.change` has no origin, email link, registrant, creation time or `version`, and loses `case_id` [07b §2]; the target KPI joins it if Q2 is (a). Fixed with the workflow migration.

**For a later step:**

- **Q8 · CellPicker.** It joins the kit gallery (step 2.3); its name is reconciled with E2, O10 and K13, which choose cells too.
- **Q9 · The verdict reply.** Whether the agent's verdict reply (M6) links D10 is for the M6 spec.
- **Q10 · From a proposal (V2).** Registering an approved change proposal here is D14's Q6.

**Built in batch 3.8** (7 Dec 2026), on mock data behind its flag:

- Choices made while building and points still open: [notes](../reviews/3.8/notes.md); the endpoints: [contract](../reviews/3.8/contract.md).
- Decisions that wait for approval: P261 to P269 (02c §21).
