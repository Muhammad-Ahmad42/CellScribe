# K13 · Field visits

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5. **Inferred**, **proposed** and **decision** mean what they mean in 02; "confirmed" marks what a source names.

## 1. Identity

| | |
| --- | --- |
| ID and name | K13 · Field visits [INV · K13] |
| Route | `/w/[workspaceId]/field-visits`, route group `(app)`, inside the app frame (C1) [06b · K13]. Query, all **inferred**, which settles D10-Q10's K13 part: `?day=` (`YYYY-MM-DD` in the workspace zone, today when absent), `?person=` (a user ID, as H2's; approved, P151), `?state=`, and `?change=` (a change ID, which opens the plan form for that change, as D10's "Plan a field visit" does) |
| Release | V1, flag `field` [06b · Flags]. With the flag off the rail has no Field visits item and the route is Page not found (A9) [06 §8]. The change kind, the test points and the change links also need `changes` (V1) |
| Label | confirmed [INV · K13; INV · Page map, "the field app … receives the visits planned on the web"; PLAN · Validating a change, step 1; DID · Change validation, step 2]. The states, kinds, plan form, reads and writes are **inferred** or **proposed**, each marked below. Who plans is a **decision** (K13-Q1) |
| Can see it | `visits.read`: Readers (WA, MG, RV, EN, VW) see every visit; a Field engineer sees the visits assigned to them only [07b · 4; ARCH · Roles]. A care agent gets A8 |
| Can act on it | Plan a visit and assign it: `visits.plan`, Engineer [07b · 4] (K13-Q1), with `assign` or `reassign` in the visit's `allowed_actions` [F3]. Open a session (K14): `field_sessions.read`. Open the change (D10): `changes.read` with `changes`. Choose cells: `cells.read`. The web never compares roles [0009 · C13] |

## 2. Reference

Not designed. It follows "List and queue · E7 Approvals" in its table form [patterns · E7], as J16 and D13 do: boards `reference/extracted/boards/e7-approvals.html` and `e7-approvals--decided-today.html`; screenshots `reference/screenshots/e7-approvals--midnight.png` and `--daylight.png`.

- The list column holds one table card per engineer, each as E7's "Decided today" table in its frame; the side card is E7's "Who approves what" with RuleRows [board e7-approvals].
- The plan form is a Card at the top of the list column, as D9's register form [D9 §4], with the Inputs board's fields [board inputs]. None of the 16 overlays fits a form that plans work (K13-Q2).
- The Day control is E1's, in `components/ui/day-filter.tsx` [E1 §5; 02b §1]; the state chips are the Tables board's filter chips with counts; rows become cards on phones [board tables].
- No map. 06 §10 loads MapLibre on D6 and K14 only, so the proposed test points show as a table here (K13-Q5).

## 3. Purpose, entry points and exits

Plan field visits and give them to field engineers; see each day's visits by engineer with their site, reason, state and the sessions that have synced; and propose test points around a registered change [INV · K13].

- **How a visit travels.** A visit planned here reaches the assigned engineer's phone at its next sync, in K2 [INV · Page map; 06b · K2]. Visits, test plans and cell lists download in advance; sessions upload later and never twice [DID · Offline and sync; 06c §6]. So a state here is what has reached CellScribe, not what is happening on site (inferred).
- **Change validation.** When a change is registered, CellScribe proposes test points around its cells; a field engineer records a baseline at those points before the change, repeats the same script at the same points after it, and the results join D10's verdict [PLAN · Validating a change, steps 1 to 4; DID · Change validation, steps 2 to 5].
- **Entry points.** The rail's Field visits item [06b · Rail areas]; D10's "Plan a field visit", with `?change=` [D10 §7]; K14's crumb, with `?day=`; the address typed.
- **Exits.** K14 from a session row; D10 from a change link or the change card.
- **Frame.** Current rail area: Field visits, icon `map-pin` [C1 §4.1].

## 4. Layout

Inside C1; main at most 1180 wide, padding 24 × 28 × 40, regions 20 apart [patterns · shell; 05 §6.1].

1. **Page header, plain** [patterns · Page header]: the title and a Mist line; at the end, primary "Plan a visit".
2. **Banners**, full width, only when they apply: the change that cannot take a visit; the 412 conflict.
3. **Body**: a row that wraps, gap 20, aligned to the top [patterns · E7].
   - **List column**, `flex: 2 1 600px`, a stack with gap 16:
     - **Plan form** (when open): a Card, padding 18 × 20, gap 16. Fields in order: Kind (SegmentedControl); Change (Select, change kind only); Cells (CellPicker); Reason (Input); Day and Due by on one row that wraps (each `flex: 1 1 160px`); Field engineer (Select); Test plan (Select) and Where to test (SegmentedControl) on one row that wraps; Test points (compact table, change kind only). Actions at the end: "Cancel" (tertiary), then "Plan visit" (primary).
     - **Toolbar**: a row that wraps, gap 12: the Day control (`?day=`), the "Engineer" Select (`?person=`; hidden for a field engineer), the state chips (`?state=`).
     - **Engineer cards**: one table card per engineer with visits that day, in a card frame (`overflow-hidden`), "Not assigned" first, then by name. Head row (padding 14 × 18): Avatar, the name as the card title, a Mist count. Columns: Due, Site, Reason, Tests, State, Sessions, and an action column. Sorted by due time, earliest first, the one sorted column, fixed. Rows 48 high; a row with sessions holds a disclosure that opens compact session rows (32 high) under it. A footer with "Show more" when a card holds more than 50.
   - **Side column**, `aside`, `flex: 1 1 300px`, a stack with gap 16:
     - **Change card** (with `?change=`): padding 18 × 20, gap 10: title, the change's reference and summary, tertiary "Open the change", the proposed points as a compact table (Point, Near cell, Place), a Mist line.
     - **How field visits work**: padding 18 × 20, gap 10: title and Mist line, four RuleRows, a compact info Banner.

## 5. Components

- **Kit.** PageHeader, Card, Table (compact rows for sessions, VisuallyHidden captions), Chip, Select, SegmentedControl, Field, Input (text, and the native date and time inputs, P44), Avatar, Pill (neutral, success, outline), Button (primary, tertiary, tertiary small, secondary small), Menu, Link, RuleRow, Banner (info, warning, critical; compact), Toast, Tooltip, Skeleton, LoadingState, EmptyState, ErrorState, `NotEnoughData`, VisuallyHidden, `ActionButton`, `Gate`, `ResourceView` [components; 05 §10; 06 §6.4, §8].
- **From earlier proposals.** D9's CellPicker, `multiple` [D9 §5]. E1's Day control with one new option, **proposed**: `allowFuture`, so "Next day" stays enabled after today; E1 disables it on today, as drawn [E1 §7]. No other new component and no new overlay (K13-Q2).
- **Code home.** Feature `field` [06 §2.2; 06b], beside J16: `components/field-visits-view.tsx`, `visits-toolbar.tsx`, `engineer-visits-card.tsx`, `visit-row.tsx`, `visit-row-card.tsx` (phones), `visit-sessions.tsx`, `visit-state-pill.tsx`, `assign-menu.tsx`, `plan-visit-form.tsx`, `test-points-table.tsx`, `change-points-card.tsx`, `field-visits-rules-card.tsx`; services `visits-service.ts`, `test-points-service.ts`, `test-plans-service.ts` and `field-engineers-service.ts` (also J16's owner choices), each with `.mock.ts` and `.http.ts`; `store/visits-store.ts` keyed by day and `store/plan-visit-store.ts`, in the workspace's registry [06 §6.3]; hooks `use-visits.ts`, `use-visits-query.ts` (nuqs parsers), `use-plan-visit.ts`, `use-assign-visit.ts`; `schemas/plan-visit.ts` (Zod). Copy in `field`. The cell search and the changes list wait for 02b §1's shared-lists question (K13-Q10).

## 6. Data

Paths sit under `/v1/workspaces/{workspaceId}`. The source names `GET /visits` for a field engineer's assigned visits [DID · Endpoints]; its filters, its use by the web and every other path below are **inferred**. Fixtures live in `features/field/mocks/`. The clock is the web's `lib/mock/clock.fixtures.ts` · `clockFixtures.referenceMorning`, Wednesday 18 Nov 2026 · 08:40 Asia/Riyadh, with `.afternoon` (18 Nov 2026 · 15:00) and `.afterWindow` (21 Nov 2026 · 08:40) added for the validation scenarios, the same names as the phone's (`apps/field/lib/mock/clock.fixtures.ts`).

**The shared visits.** Every K spec uses these; names marked † are **proposed**. Fixture `visits.fixtures.ts` · `visitsByDay`.

| Day · due | Engineer | Site and cells | Reason | Tests | State | Sessions |
| --- | --- | --- | --- | --- | --- | --- |
| 18 Nov · 08:00 | Omar Example † | Site 0233 †: NR_0233_1, NR_0233_2 | Complaint · Station Square [F8] | Standard test · along a route | In progress | 1 arriving (`sessionArriving0233`) |
| 18 Nov · 09:30 | Hamza Qureshi [J16] | Site 0412: NR_0412_1, NR_0412_2, NR_0412_3 [D5] | Open issue on NR_0412_2 | Standard test · at points | Assigned | None yet |
| 18 Nov · 11:00 | Hamza Qureshi | Site 0388: NR_0388_1 [G3], NR_0388_2 † | Complaint · Canal Street [F8] | Standard test · 2 points | Assigned | None yet |
| 18 Nov · 14:00 | Hamza Qureshi | Site 0174 †: NR_0174_1 to NR_0174_3 † | Change validation · CR-2291, "X2 link repaired on ring R-12" | Standard test · 4 points | Assigned | None yet |
| 18 Nov · 16:00 | Not assigned | Site 0415: NR_0415_1 [G3] | Open issue on NR_0415_1 † | Standard test · at points | Not assigned | None yet |
| 17 Nov · 10:00 | Omar Example | Site 0227 †: NR_0227_1, NR_0227_2 | Complaint · Sector 7, Riverside [F8] | Standard test · along a route | Done | 1 synced (`sessionRouteRiverside`) |
| 17 Nov · 15:00 | Hamza Qureshi | Site 0174 | Change validation · CR-2291 | Standard test · 4 points | Done | 1 synced, the baseline (`sessionBaseline0174`) |
| 16 Nov · 13:00 | Omar Example | Site 0412 | Open issue on NR_0412_2 | Standard test · at points | Done | 2 synced |

The two Site 0174 visits link to D10's change, the R-12 repair (`changePassed` in `features/changes/mocks/changes.fixtures.ts`: "X2 link repaired on ring R-12", "CR-2291", 23 cells, done 18 Nov 2026 · 07:00). The visits of Site 0174 and Site 0412 (NR_0412_1 to NR_0412_3, PCIs 225 to 227) use cells that D9's fixture now lists among its seeded cells with NR_0174_1 to NR_0174_3 (K13-Q11). Site 0388's complaint is at F8's Canal Street, while F8 serves Harbour Road from Site 0412's cells. The standard test runs four tests: download, upload, latency and the web page load.

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Day | `YYYY-MM-DD`, cut in the workspace zone | — | "Wed 18 Nov 2026" in the Day control | `GET /visits?day=&person=&state=&limit=50&cursor=` → `day` | `visitsByDay["2026-11-18"]` |
| Visit | `id`; `version` | — | a row; `If-Match` on assign | `data[].id`, `data[].version` [0007 · B8] (**inferred**) | `visitsByDay` |
| Due | RFC 3339, UTC | — | "09:30", 24-hour, in the zone the header line names | `data[].due_at` (**inferred**: K2 shows each visit's time [INV · K2]) | the table above |
| Site and cells | `{ code }`; `{ id, name }[]` | cells | "Site 0412" over Mist "3 cells", the names in a Tooltip | `data[].site`, `data[].cells` (**inferred**: "a trip to cells or a site" [DID · Table catalogue]) | the table above |
| Kind | enum `issue`, `complaint`, `change`, `site` | — | an icon before the reason, its word in VisuallyHidden text | `data[].kind` (**proposed**, K13-Q6: "from a case, a complaint or a change" [DID]; cases are out [02 · P8]; site visits [PLAN · Functionality map, Investigation kit]) | the table above |
| Reason | string, 1 to 120 characters | — | "Open issue on NR_0412_2"; truncated with a Tooltip | `data[].reason` (**inferred**: K2 shows the reason [INV · K2]) | the table above |
| Change | `{ id, summary, ticket_ref }` or null | — | Mist "CR-2291 · X2 link repaired on ring R-12", a link to D10 | `data[].change` [07b §2: a visit links to a change only] | the Site 0174 visits |
| Tests | `test_plan { id, name }`; `where` enum `points`, `route`; `point_count` | points | "Standard test" over Mist "4 points", "At points" (none planned) or "Along a route" | `data[].test_plan`, `.where`, `.point_count` (**inferred**: "a saved script … at fixed points or along a route" [PLAN · What it does]) | "Standard test" [PLAN · What it does; DID · wireframe, "Running: standard test"] |
| State | enum `not_assigned`, `assigned`, `in_progress`, `done` | — | the pill (section 8) | `data[].state` (**proposed**, K13-Q3: the API sets it from the assignment and the synced sessions; `done` once the phone's "Finish visit" syncs [DID · wireframe]) | the table above |
| Assignee | `{ id, display_name }` or null | — | the card's head | `data[].assignee` (**inferred**) | Hamza Qureshi; Omar Example † |
| Sessions | `{ id, started_at, ended_at, upload }[]`; `upload` `receiving` or `complete`; each also has a `phase` (`baseline` or `validation`, K14-Q5) | sessions | "None yet"; "{n} synced"; "{n} synced · {m} arriving"; a row "15:10 to 15:52 · Standard test" | `data[].sessions` (**inferred**). An arriving session is `receiving`, then `complete` only when the server's counts match what the phone sent (FA-12) | the table above |
| Allowed actions | `assign`, `reassign`, each with a reason when absent | — | `ActionButton` | `data[].allowed_actions` [F3] | `assign` on Site 0415; `reassign` on visits without sessions; none on Site 0233, reason "This visit has sessions already." |
| Counts, paging | per state; `total`; `next_cursor` | visits | "All 5", "Assigned 3"; 50 a page [DID · Conventions] | `counts`, `total`, `next_cursor` (**inferred**) | `visitsByDay` |
| Field engineers | `{ id, display_name }[]` | — | the Engineer Select, the form's Select, the assign Menu | `GET /members?role=field_engineer` (**inferred**, as J16 [J16 §6]) | `field-engineers.fixtures.ts` · `fieldEngineersNorth`: Hamza Qureshi, Omar Example †, Sara Example †, J16's three owner choices |
| Test plans | `{ id, name }[]` | — | the form's Select, "Standard test" first | `GET /test-plans` (**inferred**: plans download with visits [DID · Offline and sync]) | `test-plans.fixtures.ts` · `testPlansNorth`: "Standard test", "Latency only" † |
| Changes to validate | `{ id, summary, ticket_ref, done_at }[]` | — | the Change Select: "CR-2291 · X2 link repaired on ring R-12" | `GET /changes?verdict=waiting_for_window` (D9's **inferred** list [D9 §6]) | `changes-for-visits.fixtures.ts` · `changesForVisits` (R-12 with `changePassed`'s ID and texts) |
| Test points | `{ id, name, lat, lon, near_cell { id, name } }[]`, or `not_enough { cells_without_place }` | degrees | "Point 1"; "NR_0174_2"; "24.7012, 46.6620", four places, as D5 | `GET /changes/{changeId}/test-points?cells=` (**inferred**), read from the new `field.test_point` table (site, sector, latitude, longitude, label, order): one point per sector at 200 m from the site plus one at the site, at most 12; a result matches a point within 50 m (ADR 0010 · K13-Q7; the distances wait for the pilot radio team) | `test-points.fixtures.ts` · `testPointsR12Site0174` (four points, coordinates from faker on the fixed seed, the four of D10's `verificationWithField`); `testPointsNoPlace` |
| Cell search | `{ id, name, site }[]` | — | the CellPicker's list, ten at most | `GET /cells?q=&limit=10` [DID · Endpoints, Network] | `cells.fixtures.ts` · `cellSearchSite0174` |
| Zone, user, capabilities, flags | IANA zone; uuid; `Capability[]`; flags | — | the zone in the header line and the form's help | `GET /v1/me` [0009 · /v1/me] | `lib/session/mocks/me.fixtures.ts` · `meFixtures.engineer` ("Asia/Riyadh"), `meFixtures.fieldEngineer` (Hamza Qureshi), `meFixtures.viewer` |

**Writes** (**inferred** paths):
- Plan: `POST /visits` with an `Idempotency-Key`. Body: `kind`, `reason`, `cell_ids`, `due_at` (UTC, from the day and time read in the workspace zone), `assignee_id` or null, `test_plan_id`, `where`; with a change, `change_id` and `test_point_ids`. Answers 201 with the visit. Fixtures `planVisitRequest`, `planVisitCreated`, `planVisitUnknownCell` (422 with `errors[]` on `/cell_ids/0`).
- Assign: `PATCH /visits/{visitId}` with `{ assignee_id }`, `If-Match` and an `Idempotency-Key`. Answers 200 with the visit; 409 `visit-has-sessions`; 412. Fixtures `assignVisitDone`, `assignVisitConflict`.

Scenarios [06 §7]: default `visitsByDay` at the clock; empty `visitsEmptyDay` and `visitsNone`; slow; error (503); no permission (403). Feature scenarios: `?change=` with `testPointsR12Site0174` or `testPointsNoPlace`; `fieldEngineersNone`; `meFixtures.fieldEngineer`. Partial and stale do not apply (section 8).

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Open the form (the inventory's "Plan a visit") | Primary "Plan a visit", the empty state's button, or arriving with `?change=` | The form opens at the top of the list column; focus moves to "Kind"; a kept draft fills it [06 §5; P35]. With `?change=`: Kind "Change validation", the change chosen | `visits.plan` | none | The form shows | Disabled with its reason [06 §8] |
| Plan visit | Primary "Plan visit" | Zod, then `POST /visits` with a key made once per press [06 §6.4]; the form closes, its draft is cleared, `?day=` moves to the visit's day and focus moves to the new row | `visits.plan` | none: nothing leaves the company; the phone takes the visit at its next sync | Toast "Visit planned · Site {code}, {day}"; with an engineer, "Visit planned · Site {code}, {day}. {name} gets it at the next sync." | Messages under the fields (Zod, or 422 `errors[]`), input kept; 5xx, time-out or network: the form's critical banner; 429: alert toast with the wait |
| Cancel | Tertiary "Cancel" | Closes the form and clears its draft; with typed input, the shared unsaved-changes guard asks first [06 §10] | anyone | the guard, only with input | Focus returns to "Plan a visit" | — |
| Choose the kind | The Kind SegmentedControl | "Change validation" shows Change and Test points and fills an empty Reason with "Change validation"; another kind hides them and drops `?change=` | `visits.plan` | none | The form changes; the live region names the kind | — |
| Choose the change | The Change Select | Sets `?change=`; loads the points near the chosen cells | `changes.read` | none | The change card and the form's points fill | In the points table: "Couldn't load the test points." with "Retry" |
| Assign it (the inventory's) | Tertiary small "Assign" (not assigned) or "Reassign" (assigned, no session) | Opens the kit Menu "Assign to", the current engineer checked; a choice sends the `PATCH`; the row moves to that engineer's card and keeps focus | `visits.plan`, and `assign` or `reassign` in `allowed_actions` | none (K13-Q8) | Toast "Assigned to {name} · Site {code}" | Alert toast "Couldn't assign the visit" with "Retry"; 409: alert toast "This visit has sessions now, so it stays with {name}." and a reload; 412: the conflict banner and a reload |
| Show the sessions | The Sessions cell's button, "{n} synced" | Opens or closes the session rows under the visit | `visits.read` | none | The rows show | — |
| Open a session (the inventory's) | "Open session" on a session row | Opens K14 [06b · K14] | `field_sessions.read` | none | K14 opens | Disabled with its reason |
| Open the change | The Mist change link, or "Open the change" in the change card | Opens D10 [06b · D10] | `changes.read`, with `changes` | none | D10 opens | Plain text with the flag off; disabled with its reason without the capability |
| Change the day | The Day control: the day button opens the date input; "Previous day" and "Next day" step one day | Sets `?day=` (left out for today) | `visits.read` | none | The list shows that day; the live region says "{n} visits on {day}" | The list's error state |
| Filter | The Engineer Select; a state chip | Sets `?person=` or `?state=`; "All" leaves them out | `visits.read` | none | As above | As above |
| Show more | Tertiary small in a card's footer | Loads the next 50 with the cursor | `visits.read` | none | Rows added; focus stays | Inline "Couldn't load more visits." with "Retry" |

A disabled action stays focusable (`aria-disabled`) and shows its reason on hover and focus, from `required_roles` or the API's reason in `allowed_actions` [06 §8; 0009 · C13].

## 8. States

| State | When | Exact copy |
| --- | --- | --- |
| Default | visits loaded (default scenario) | Title "Field visits". Line "Visits for the field app, by day and engineer. A state shows what the phones have synced. Times in {zone}." Button "Plan a visit". Day control "Previous day", "{Wed 18 Nov 2026}", "Next day". Select "Engineer", first option "All engineers". Chips "All {n}", "Not assigned {n}", "Assigned {n}", "In progress {n}", "Done {n}". Card head "{name}" (or "Not assigned") · "{n, plural, one {# visit} other {# visits}}". Caption "Visits for {name} on {day}". Headers "Due", "Site", "Reason", "Tests", "State", "Sessions", and "Actions" in VisuallyHidden. Site "Site {code}" · "{n} cells". Tests "{plan}" · "{n} points", "At points" or "Along a route". Sessions "None yet", "{n} synced", "{n} synced · {m} arriving". Row actions "Assign", "Reassign" |
| State pills (**proposed**, K13-Q3) | per row | "Not assigned" (neutral, `user-round-x`); "Assigned" (neutral, `user-round-check`); "In progress" (neutral, `loader`); "Done" (success, `circle-check`). Icons confirmed in the step 2.2 mapping [05 §9] |
| Session rows | the disclosure open | "{start} to {end} · {plan}", then the pill "Synced" (success, check) or "Arriving" (neutral, `refresh-cw`) with Mist "Last data {time}", then "Open session" |
| Change card | `?change=` | Title "Test points for this change"; "{ref} · {summary}"; tertiary "Open the change". Caption "Proposed test points"; headers "Point", "Near cell", "Place". Mist "Proposed around the change's cells. Test the same points before the change and after it." With no cell chosen: "Add the cells to test, and the points near them show here." |
| Not enough data | `testPointsNoPlace` | `NotEnoughData` with the outline pill: "Not enough data" · "{n} of these cells have no coordinates or azimuth on record, so CellScribe can't place points near them." · tertiary small "Open sites and cells" (J9, with `sites_and_cells`). The visit can still be planned; the field engineer marks points on site (K4) |
| Side card | always | Title "How field visits work"; Mist "From the plan to the results." RuleRows "Plan" · "An engineer plans the visit and assigns it"; "Phone" · "It reaches the field app at the next sync"; "Sessions" · "They show here once the phone uploads them"; "Offline" · "Phones keep 7 days of sessions". Compact info Banner "A phone without signal syncs later, so today's states can lag behind the field." |
| Form | open | Title "Plan a visit"; Mist "It reaches the field engineer's phone at its next sync." Fields, label then help: "Kind" · "Open issue", "Complaint", "Change validation", "Site visit"; "Change", first option "Choose a change" · "Changes still waiting for their window."; "Cells" (placeholder "Find a cell") · "Add the cells to test, all on one site."; "Reason" (placeholder "For example, Open issue on NR_0412_2") · "What the field engineer sees on the phone."; "Day" and "Due by" · "In {zone}."; "Field engineer (optional)", first option "Assign later"; "Test plan"; "Where to test" · "At points", "Along a route"; "Test points" · "{n} test points proposed". Buttons "Cancel", "Plan visit" |
| No field engineers | `fieldEngineersNone` | Compact info Banner in the form: "No field engineers in this workspace yet. Plan the visit now and assign it once someone joins." "Assign" is disabled with that reason |
| Validation | a check fails | Under the field, critical icon and: "Choose the change."; "Add at least one cell."; "Keep the cells to one site."; from a 422, "No cell called {name} in this workspace."; "Say why the visit is needed."; "Keep it to 120 characters."; "Enter the day of the visit."; "Choose today or a later day."; "Enter the time, such as 09:30."; "Choose a test plan."; from a 422, "{name} isn't a field engineer here any more. Choose someone else." Focus moves to the first field in error; nothing typed is lost [INV · States] |
| Plan failed | 5xx, time-out or network on the write | Critical banner at the top of the form: "**Couldn't plan the visit.** {cause line} Nothing was lost, and your entries are kept." (06 §9) |
| Change can't take a visit | `?change=` names no change, or one already judged | Warning banner: "**That change isn't open for field tests.** It no longer exists, or its verdict is in. Choose another change." |
| Loading | first load (slow scenario) | The toolbar, then two cards of four rows in skeleton, 48 high; the side card's copy stays; `aria-busy="true"` |
| Empty, day | no visit that day (`visitsEmptyDay`) | In a card, the Cards board's form [02 · P12]: "No visits on {day}" · "Plan a visit, or pick another day." · small secondary "Plan a visit" (hidden without `visits.plan`) |
| Empty, never | `visitsNone` | "No field visits yet" · "Plan a visit and assign it to a field engineer. It reaches their phone at the next sync." · small secondary "Plan a visit" |
| Empty, filtered | the filters match nothing | "No visits match on {day}" · "Pick another state or engineer, or show them all." · small secondary "Show all visits" |
| Field engineer | `meFixtures.fieldEngineer` | Line "Your visits, by day. A state shows what your phone has synced. Times in {zone}." No Engineer Select; one card, theirs. "Plan a visit" and "Reassign" disabled with their reason. Empty: "No visits for you on {day}" · "Visits assigned to you show here and in the field app." |
| Error | the list fails (error scenario) | In the list column: critical icon and "Couldn't load the visits" · the shared cause line and "Nothing was lost." (06 §9) · "Reference {traceId}" · "Retry". The side card keeps working |
| No permission | no `visits.read`, or 403 | Access denied (A8) in place. Without `visits.plan`, "Plan a visit", "Assign" and "Reassign" are disabled with the reason from `required_roles`, such as "Engineers plan and assign visits" |
| Release off | `field` off | A9 in place; no Field visits item in the rail |
| Conflict | 412 on assign | Warning banner: "This visit changed since you opened the page. It now shows the latest." |
| Success | a visit planned or assigned | The toasts of section 7 |
| Rate limited | 429 | Alert toast: "Too many requests. Try again in {seconds} seconds." |

Partial data, Stale, Waiting for approval and Offline do not apply as page states: an arriving session is a row's state, the page shows no imported KPI data, a visit waits for no approval, and offline belongs to the field app [06 §9].

## 9. Overlays and emails

- No overlay of its own: the form sits in the page (K13-Q2), with the unsaved-changes guard [06 §10]. The assign Menu is the kit's menu, not one of the inventory's overlays (inferred). O14 at the root keeps the typed draft (P35); the frame's O1 to O4 (C1).
- O4's help (**proposed**): "Plan a visit and assign it to a field engineer. It reaches their phone at the next sync, and its sessions show here once they upload."
- **Emails.** None. The assigned engineer's phone shows a notification [DID · Permissions, "Notifications · The first visit is assigned"]; how it is sent is K2's (K13-Q8).
- **Live updates.** The store reloads on mount and when the events store reports a visit or session change for the shown day; event names are fixed with the contract [06 §6.5] (K13-Q10).

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The columns that hold lists, tables, charts and grids take the room; side columns, forms, menus and dialogs keep their desktop width |
| Desktop, 1280 and up | The list column and the side column side by side (they need 920); every column of the tables |
| Laptop, 1024 to 1279 | The icon rail; at 1024 the side column wraps under the list, the change card first; "Tests" folds under "Reason" |
| Tablet, 768 to 1023 | The menu sheet; padding 24 [02 · DS4]; the tables scroll inside their frames [05 §6.2]; targets 44 on coarse pointers [02 · DS5] |
| Phone, under 768 | The bottom bar; padding 16. "Plan a visit" under the line at full width. The toolbar stacks: the Day control, the Select, the chips (wrapping). Rows become cards [board tables]: "{due} · Site {code}" with the state pill, the reason, "{plan} · {n} points", the sessions line with its button, then "Assign" at full width. The form's fields stack at full width and its points table becomes cards |

## 11. Motion

- The page-change preset (fade, 8 px rise, `--dur-panel`) [06 §4]; reduced motion: fade.
- The form opens and closes with a height and fade change over `--dur-menu`, as J16's panel; reduced motion: no movement. Session rows open without motion. A row that moves to another card moves without motion, and focus follows it.
- The assign Menu uses the menu preset; reduced motion: fade. Toasts slide over `--dur-panel`; reduced motion: fade. No list stagger [02 · P42]. Skeletons pulse, still under reduced motion.

## 12. Accessibility

- `main` holds an `h1` "Field visits". Each engineer card is a `section` named by its `h2`; the side cards sit in an `aside` named "About field visits", each with an `h2`.
- Tables have captions and `th scope="col"`; the site is the row header (`scope="row"`). Times and counts use tabular numerals; the zone is named in the header line and in each time's accessible name.
- The sessions button has `aria-expanded` and `aria-controls`, named "Show {n} sessions for Site {code}". "Assign" is named "Assign the visit to Site {code}". The Menu is `role="menu"` with `menuitemradio` items, the current engineer checked.
- Pills are an icon and a word [MP 6.11]; the kind icon carries its word in VisuallyHidden text. The Day control is a `role="group"` named "Day", as E1; the chips are a group named "State", each `aria-pressed`.
- One polite live region announces the day and its count, an assignment and the form's result; failures use `role="alert"`.
- Keyboard order: "Plan a visit"; the open form; the toolbar; each card's rows (the sessions button, "Open session", "Assign"); the side cards. A disabled action stays focusable and exposes its reason through the tooltip and `aria-describedby`.
- `--focus-ring` on every control; AA in Midnight and Daylight; cards turn solid under reduced transparency or solid surfaces (P43).

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | With `field` off the route is A9 and the rail has no Field visits item | "K13 is not found with the flag off" |
| 2 | On 18 Nov the page shows Not assigned, Hamza Qureshi's visits at 09:30, 11:00 and 14:00, and Omar Example's, each with site, reason, tests, state and sessions | "K13 lists the day's visits by engineer" |
| 3 | The Day control moves to 17 Nov and shows the synced baseline at Site 0174; "Next day" stays enabled after today | "K13 moves between days" |
| 4 | "Plan visit" posts once with an idempotency key, then shows the visit on its day; a failed check keeps the input | "K13 plans a visit"; Playwright: "K13 plans a visit and assigns it" |
| 5 | Arriving with `?change=` opens the form on Change validation with the four proposed points | Playwright: "K13 plans a validation visit from D10" |
| 6 | Cells without coordinates show Not enough data, and the visit can still be planned | "K13 plans a visit without test points" |
| 7 | Assign moves a visit to the chosen engineer; 409 and 412 show their copy | "K13 assigns and reassigns a visit" |
| 8 | A visit with sessions shows no enabled Reassign, and each session opens K14 | "K13 opens a synced session" |
| 9 | A field engineer sees only their visits, without the Engineer Select, with planning disabled and explained | "K13 shows a field engineer their own visits" |
| 10 | Without `visits.plan` the actions are disabled, focusable, with a reason | "K13 explains the disabled planning actions" |
| 11 | Empty, error, no-permission, conflict and rate-limit states show their copy | "K13 shows its states" |
| 12 | Under 768 rows become cards and the form stacks | Playwright: "K13 fits a phone" |
| 13 | No serious or critical axe violation in both themes at 1440, 1024 and 390, form open and closed | Playwright: "K13 passes accessibility checks in both themes" |

**Before the V1 build:**

- **K13-Q1 (user) · Who plans and assigns visits.** 06b says no source names who [06b · K13]; 07b gives `visits.plan` to the Engineer. Options: (a) Engineers, as 07b and the change validation flow ("an engineer, with a field engineer") [DID · Change validation]; (b) Engineers and Managers, if managers dispatch the field team; (c) field engineers also plan their own. Recommendation: (a), adding (b) if the pilot's managers dispatch.
- **K13-Q2 (user) · Where the plan form sits.** No overlay of the 16 fits. Options: (a) a Card in the page, as D9's register form; (b) the kit Drawer, as J11, J12 and J14 open items; (c) a new overlay, O17 "Plan a visit", added to the inventory. Recommendation: (a): the page has room, and no new overlay is needed.
- **K13-Q3 (user) · States, and changing a visit.** Proposed states: Not assigned, Assigned, In progress, Done, set by the API. The inventory names plan and assign only, so a wrong visit cannot be moved to another day or cancelled. Options: (a) as written; (b) add "Cancel visit" with O13's short form, and the day and time editable until a session syncs. Recommendation: (b), since otherwise a wrong visit stays on a phone.
- **K13-Q4 (user) · The form's rules (proposed).** One site per visit; kinds "Open issue", "Complaint", "Change validation" and "Site visit"; a reason of 1 to 120 characters; a day from today on; "At points" or "Along a route". Recommendation: accept.
- **K13-Q5 (user) · Test points.** They show as proposed and cannot be changed here. Options: (a) as written, the engineer marks other points on site; (b) move, add or drop points on a map here, which loads MapLibre on K13 against 06 §10. Recommendation: (a) in V1.
- **K13-Q8 (architect) · Reassigning, still open in part.** How an assignment notification reaches a phone, in air-gapped installs too, is not answered (pull only and no push in V1, FA-12 and FA-13; see FA-11 for background sync).

**Settled by ADR 0010 (20 Nov 2026):**
- **K13-Q6 · ADR 0010:** (a); `field.visit` gains `kind`, `reason` and the change link only.
- **K13-Q7 · ADR 0010:** `field.test_point` (site, sector, latitude, longitude, label, order); one point per sector at 200 m plus one at the site, at most 12; a result matches a point within 50 m. Needs input: the pilot's radio team on the distances.
- **K13-Q8 · ADR 0010:** pull only; a reassigned visit leaves the phone at the next sync; sessions recorded for it still upload and are accepted (measurements are never refused because of a reassignment).
- **K13-Q9 · ADR 0010:** one visits read with filters, paging and counts; K14 one read; the track simplified on the server (10 m, at most 2,000 points); an arriving session is `receiving`, then `complete`.

**For a later step:**

- **K13-Q10 · Contract (step 2.5).** The paths above; the cell search and the changes list shared with D9, E2 and O10 (02b §1, shared lists; 06 Q20); the visit and session event names.
- **K13-Q11 · Fixtures and kit.** D9's fixture adds the seeded cells of Site 0412 and Site 0174 to the R-12 change (settled below); J16's owner choices take `fieldEngineersNorth`; the Day control's `allowFuture` joins the kit gallery (step 2.3).
- **K13-Q12 · Other entry points.** No source puts "Plan a field visit" on D4 or F8; the V2 kit opens complaint and site visits "from the worklist" [PLAN · What it does]. Set when V2 is planned.

**Settled in the group review (main thread, 20 Nov 2026):**
- The shared visits are one set for every K spec: Site 0412 at 09:30 (open issue on NR_0412_2, 3 points, PCIs 225 to 227); Site 0388 at 11:00 (complaint at Canal Street, 2 points); Site 0174 at 14:00 (validation of CR-2291, "X2 link repaired on ring R-12", 4 points, as D10's `verificationWithField`).
- D9's fixture adds NR_0412_1 to NR_0412_3 and NR_0174_1 to NR_0174_3 to its seeded cells (K13-Q11 answered).
- D10-Q10 is answered: "Plan a field visit" opens K13 with `?change=`.
- The web's `clockFixtures` gain `afternoon` and `afterWindow`.

**Built in batch 3.8** (7 Dec 2026), on mock data behind its flag:

- Choices made while building and points still open: [notes](../reviews/3.8/notes.md); the endpoints: [contract](../reviews/3.8/contract.md).
- Decisions that wait for approval: P261 to P269 (02c §21).
