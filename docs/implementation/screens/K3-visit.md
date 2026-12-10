# K3 · Visit

Step 1C, group K · 20 Nov 2026. Field app (React Native with Expo), built in Phase 7 [MP 10]. The plan is [06c](../06c-field-app.md); this spec follows its section 9. Source tags as in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | K3 · Visit |
| Route | `/(app)/visits/[visitId]`, a stack screen above the tabs, so no tab bar; behind the device-token guard [06c §4]. Also opened by a notification link, `cellscribe-field://visits/{visitId}` (inferred; P93) |
| Release | V1, flag `field` [06b · Flags; 06c §4]. "Radio view" shows on Android only [INV · K4]. The Checklist, Photos and Azimuth and tilt entries are V2, flag `field_kit` [INV · K10 to K12; 02 · N9]. The iOS app (V2) shows no "Radio view" |
| Label | confirmed: "the site and its cells, the change or complaint behind the visit, the test points or route" and "Start the tests" [INV · K3]; "cells and their open issues, a map, … the test plan" [DID · Screen map]; MapLibre on self-hosted tiles [PLAN · Build and distribution]; the wireframe's "Visit · site 0412" [DID · Wireframe]. "Run the validation" opening K7 is confirmed by K7's action [INV · K7]. The list form of the points and "Tests on this visit" are **inferred**. "Finish visit" here is a **decision** of this spec (K3-Q1) |
| Can see it | The field engineer the visit is assigned to (`visits.read`, FE sees assigned visits only [07b · 4]) |
| Can act on it | Start the tests, Run the validation, Radio view: `field_sessions.record` (FE [07b · 4]) and `record` in the visit's `allowed_actions` [F3]. Finish visit: `finish` in `allowed_actions`; its capability is K3-Q8. Map controls and opening a test: anyone who sees the visit |

## 2. Reference

No board exists for the phone. K3 follows the DID's wireframe, `docs/sources/markdown/media/database-and-interface-design/image4.png`, left phone, "Visit · site 0412" [06c §9]:
- Kept: the title "Visit · site 0412"; the line "Due today · 3 cells"; the map of the site with its three sectors; the "Cells" list with "NR_0412_2 · open issue" marked; one primary button at the bottom.
- Changed: "Start session" becomes "Start the tests", the inventory's words [INV · K3; 02 · N9]. The "Checklist" bar is V2 (`field_kit`) and becomes an entry to K10.
- Added from the sources: the reason, the complaint or change behind the visit, the list form of the points, the test plan [INV · K3; DID · Screen map]. The body stacks cards in one column, as D4's detail pattern does on a phone [patterns · D4].

Look: Daylight by default, solid surfaces, no glass (P91) [06c §8].

## 3. Purpose, entry points and exits

Give the field engineer everything about one visit (where, why, which cells, which points, which tests) on the phone with or without signal, and start the work from there [INV · K3; DID · Field app UX].

- **Entry points.** A K2 row or "Open next visit"; a notification for an assigned visit; K5, K6 and K7 going back; K4 going back.
- **Exits.** K2 (back, or after "Finish visit"); K5 "Start the tests"; K7 "Run the validation"; K4 "Radio view"; K6 for a test already saved; K8 from the access-changed banner; K10 to K12 in V2.
- **One visit, several tests.** A visit can hold several sessions [DID · Table catalogue, `field.session`], so K3 is where the visit is finished (K3-Q1).

## 4. Layout

Values in dp from the theme; 16 body text [06c §8, §9]. Top to bottom:

1. **Safe area**, then the **header** (`PageHeader`, phone form, with back), padding 16 at the sides, 8 above and below. A row: the back IconButton (48) named "Back to Today", then, at the end, tertiary "Radio view" with `radio-tower` (Android only). Under it the `h1` at 24/32, weight 600, wrapping: "Visit · site 0412". Then the Mist line at 14/20, tabular: "Due today 09:30 · 3 cells". Then the reason at 14/20 with its 16 icon (K2's icons).
2. **Banner slot**, padding 16 at the sides, stack with gap 8: access changed, finished, partial, stale, offline, in that order.
3. **Body**, a `ScrollView` with padding 16 and a stack with gap 16. No pull to refresh, since the map takes vertical drags (proposed); the sync runs from K2 and K8.
   1. **Reason card** (`Card`), only for a complaint or a change; section 8 gives its lines.
   2. **Map card** (`MapPanel`, `visit` variant): the map keeps a 16:9 ratio of the column width (computed geometry). The site sits at the centre with its cells as sectors at their azimuths; the points carry their numbers, or the route is a line with its start and end marked. At the end, a stack of three IconButtons (48, outline): zoom in, zoom out, fit to the points. The attribution sits at the bottom start, at 12/16.
   3. **Test points**, the list form of the same points: `h2` "Test points" at 16/24, weight 600; one `ListRow` per point: the number in a `RankBadge`, the label, and a Mist line with the point's state. A route is one row.
   4. **Cells** card: `h2` "Cells"; one row per cell: the name at 16/24, weight 600; Mist "Sector {n} · {band}"; an open issue adds its severity Pill and one line under the name.
   5. **Test plan** card: `h2` "Test plan"; the plan's name; `RuleRow`s "Tests" and "Where".
   6. **Tests on this visit**: `h2`; one `ListRow` per saved session, opening K6; Mist "No tests yet." when none.
   7. **V2 entries** (`field_kit`): "Checklist" with a `Progress` bar as the wireframe draws it, "Photos", "Azimuth and tilt", each a `ListRow` with a chevron. Not rendered in V1 [06 §8].
4. **Action bar** (`ActionBar`, proposed in K4), at the bottom above the safe area, padding 12 × 16: one primary Button, large, full width, and at most one secondary under it or beside it (section 7).

## 5. Components

- **Phone kit** [06c §3]: `PageHeader` (phone form, with back), `Card`, `ListRow`, `RankBadge` (P14, for the point numbers), `RuleRow` (P14), `Pill` (critical, warning, neutral, success; sm), `Banner` (info, warning, critical, success; compact), `Button` (primary lg block; secondary; tertiary), `IconButton` (outline), `Progress` (V2 checklist), `Sheet` (the finish confirmation), `EmptyState`, `ErrorState`, `LoadingState` with `Skeleton`, `Toast`.
- **Proposed elsewhere in group K:** `ActionBar` (K4 §5). K2's `SyncStatus` is not shown on K3, which has no tab bar.
- **Proposed: `MapPanel`, phone form** (`apps/field/components/`), mirroring the web's proposed `MapPanel` [D6 §5]:
  - Purpose: MapLibre (`@maplibre/maplibre-react-native` [06c §2]) on self-hosted tiles, with the OpenStreetMap attribution [06 §10].
  - Form: cells as sectors at their azimuths, or a circle round the site when there is none, as D6 draws them; a cell with an open issue filled with its severity's soft colour and stroked in its colour; test points as numbered markers; a route as a line with start and end markers; zoom in, zoom out and "Fit to the points" as kit IconButtons [DID · Components "Map panel"].
  - Variants: `visit` (K3). K14's web form stays K14's.
  - Without tiles on the phone, the same layers draw on the plain surface colour (section 8). Extends the Colour board's status colours and the Cards board's panel. Geometry sits in the theme's chart object, as on the web [05b §7.6].
- **Code home.** Route `app/(app)/visits/[visitId]/index.tsx` only composes. Feature `features/visits`: `components/visit-screen.tsx`, `visit-header.tsx`, `reason-card.tsx`, `visit-map-card.tsx`, `test-point-list.tsx`, `cell-list.tsx`, `test-plan-card.tsx`, `visit-tests-list.tsx`, `visit-action-bar.tsx`, `finish-visit-sheet.tsx`; `hooks/use-visit.ts`, `use-visit-actions.ts`; `repositories/visits-repository.ts`; `store/visit-detail-store.ts`. The sessions of a visit are read through a shared read in `lib/db`, since K3, K5 and K6 sit in different features (inferred; K8-Q1). Copy in the `visits` messages.

## 6. Data

Same path as K2: fixtures → mock service → local repository → store → component. Everything K3 shows came with the visits download; K3 makes no read of its own [DID · Offline and sync "Visits, test plans and cell lists download when assigned"].

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Visit | `{ id, site, due_at, kind, reason, state, finished_at, downloaded_at }` | — | the header; K2 §6 gives each field | `GET /v1/workspaces/{workspaceId}/visits` (K2), from the local store | `features/visits/mocks/visits.fixtures.ts` · `visitsFixtures.today` |
| Site position | `{ lat, lon }` | degrees | the map's centre | → `site` (**inferred**: the site upload carries coordinates [P27; INV · J9]) | proposed values near each site, fixed in the file |
| Cells | `{ id, name, sector, band, pci, azimuth_deg, lat, lon }[]` | degrees | "NR_0412_2"; "Sector 2 · n78"; sectors on the map | → `cells` (**inferred**: "cell lists download" [DID · Offline and sync]); `sector` and `band` [07b §2, `net.cell`] | visit 1: NR_0412_1 to NR_0412_3, sectors 1 to 3, n78, PCIs 225, 226 and 227 (K4's proposal; K3 carries `pci` for K4 and does not show it; NR_0412_2 as D4: "site 0412, sector 2 · n78"; the others proposed). Visit 2: NR_0388_1 and NR_0388_2; visit 3: NR_0174_1 to NR_0174_3; no open issue (as K13 §6, partly proposed there) |
| Open issue | `{ severity, kpi_name, day, severity_reason }` or null, per cell | — | severity Pill (icon and word); "Open issue: {kpi_name}. {severity_reason}, {day}." | → `cells[].open_issue` (**inferred**; K3-Q5) | NR_0412_2: critical, "PSCell change success", 17 Nov, "Second day below normal on a busy cell" (D4's `issuesFixtures.nr04122`) |
| Complaint | `{ place, time_of_day, window { from_day, to_day }, received_at, summary }` or null | — | the complaint card | → `complaint` (**inferred**; K3-Q5, K3-Q6) | visit 2: "Canal Street" (F8's `.all` complaint, assigned to "Sam Example"; F8 serves Harbour Road from Site 0412's cells), "evenings", 15 to 17 Nov, received 13:45Z → "17 Nov · 16:45" (window, time and summary **proposed**, since F8 gives Canal Street none); summary "Slow mobile data in the evenings" (proposed) |
| Change | `{ id, summary, ticket_ref, done_at, after_window_end, phase, baseline }`; `phase` `baseline` or `validation`, set by the API; `baseline` `{ recorded_at, by_name, point_count }` or null | — | the change card | → `change` (**inferred**: a visit links to a change [07b §2]; `phase` and `baseline` K3-Q3) | visit 3: D10's `changePassed` row: "X2 link repaired on ring R-12", "CR-2291", done 2026-11-18T04:00:00Z, window to 2026-11-21T04:00:00Z, `validation`; baseline 2026-11-17T12:10:00Z, Hamza Qureshi, 4 points: K13's `sessionBaseline0174` from the 17 Nov 15:00 visit (time proposed); the same four points as D10's `verificationWithField` |
| Test plan | `{ id, name, tests[], mode, points[], route }`; tests `download`, `upload`, `latency`, `web`; mode `points` or `route`; point `{ id, number, label, lat, lon }`; route `{ length_m, path[] }` | m | "Standard test"; "Download, upload, latency, web page load"; "3 points"; "Route · 2.4 km" | → `plan` (**inferred**: plans download with visits; no plan endpoint is named [04b · `field.test_plan`]) | "Standard test", four tests (download, upload, latency and the web page load, D10's "Web page load"); 3 points for visit 1, 2 for visit 2, 4 for visit 3 (its baseline's points); labels "Point 1" to "Point 4" (proposed) |
| Point state | `not_tested` or `tested { at }` per point | — | "Not tested"; "Tested 08:12" | local, from the sessions recorded on this phone (**inferred**) | `.inProgress` |
| Tests on this visit | `{ id, kind, started_at, ended_at, plan_name, sync_state }[]`; kind `test`, `baseline`, `validation`; sync_state `saved`, `waiting`, `synced`, `failed` | — | "08:05 to 08:28 · Standard test"; neutral Pill "Saved on the phone", success "Synced", critical "Couldn't upload" | local (`lib/db` read, K8-Q1); written by K5 to K7 | `.inProgress`, `.finished` |
| Allowed actions | `record`, `finish`, each with a reason when absent | — | the action bar | → `allowed_actions` (**inferred** [F3]; K3-Q8) | every visit: `record`; `finish` once a session is saved |
| Capabilities, zone, platform | strings; IANA zone; `android` or `ios` | — | gates; "times in Asia/Riyadh" in the accessible name | `GET /v1/devices/me` [06c §5.4]; `expo-device` | `deviceSessionFixtures.enrolled` ("Pixel 8", Android) |
| Map tiles | `ready`, `missing` for the visit's area | — | the map card | one map pack per visit area (radius 2 km, zoom 12 to 16, at most 25 MB a visit and 300 MB a phone) through one signed address, downloaded with the visit and pruned 7 days after the visit is synced (FA-15; the tile source and its licence for offline copies are an input still to collect) | `ready` by default; `missing` in the offline scenario |
| Connection, sync | from `lib/sync` | — | the offline and access-changed banners | local | `apps/field/lib/sync/mocks/sync.fixtures.ts` · `syncFixtures.waiting` |
| Clock | instant | — | "today", "Due today 09:30" | — | `apps/field/lib/mock/clock.fixtures.ts` · `clockFixtures.referenceMorning` (18 Nov 2026 · 08:40 Asia/Riyadh); `.afternoon` and `.afterWindow` are K7's |

**Fixture states** (all **proposed** beyond the brief's three visits): `visitsFixtures.partial` (visit 3's plan not on the phone); `.stale` (downloaded 17 Nov 2026 · 16:05); `.inProgress` (visit 1, one session 08:05 to 08:28 at points 1 and 2, before the fixture clock); `.finished` (the same, state `done`, finished 08:36); `.baselineVisit` (visit 3 with `phase` `baseline` and no baseline yet); `.routeVisit` (visit 2 changed to run along a 2.4 km route, to show the route mode; K13's sites 0233 and 0227 are route visits); `.removed` (visit 2 as a tombstone). Scenarios: default, offline (tiles `missing`), slow network, access changed, revoked, error (the local read fails).

**Write**, queued in the outbox and sent by `lib/sync` [06c §6]: `POST /v1/workspaces/{workspaceId}/visits/{visitId}/finish` with an `Idempotency-Key` and `{ finished_at }` (**proposed**: no source names a write for "finish the visit" [DID · Endpoints]; K3-Q8).

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Start the tests | Primary "Start the tests" (secondary on a change visit in its validation phase, and once a test is saved) | Pushes K5 at `/(app)/visits/{visitId}/tests` with the plan; K5 asks for location [DID · Permissions] | `field_sessions.record` and `record` | none | K5 opens | Disabled with its reason under it: "The test plan hasn't downloaded." or "Your role can't record tests. Ask your admin." |
| Run the validation | Primary "Run the validation" when the visit links to a change in its `validation` phase | Pushes K7 at `/(app)/visits/{visitId}/validation` [06c §4] | as above | none | K7 opens | As above |
| Radio view | Tertiary "Radio view" in the header (Android) | Pushes K4 at `/(app)/visits/{visitId}/radio` | `field_sessions.record` | none | K4 opens | Not shown on iOS (section 8) |
| Open a test | A row in "Tests on this visit" | Pushes K6 at `/(app)/visits/{visitId}/sessions/{sessionId}` | `visits.read` | none | K6 opens | — |
| Zoom in, zoom out | IconButtons on the map | Changes the zoom by one level | — | none | The map moves | — |
| Fit to the points | IconButton on the map | Frames the site and every point, or the whole route | — | none | The map moves | — |
| Select a point | Tap a marker, or a point row | Marks the point on the map and shows its label and state in a callout (proposed) | — | none | The live region says "{label}, {state}" | — |
| Finish visit | Primary "Finish visit" once a test is saved on this visit (**decision**, K3-Q1) | Stores state `done` and `finished_at` on the phone, queues the write, returns to K2 | `finish` in `allowed_actions` | The Sheet, only when a point has no results (**proposed**, K3-Q2) | Toast on K2 "Visit finished · {site}"; the row shows "Done" | Toast "Couldn't finish the visit. Nothing was lost. Try again." The upload's own failure shows on K8 |
| Keep testing | Secondary in the Sheet; also the back gesture | Closes the Sheet | — | — | Focus returns to "Finish visit" | — |
| Open the sync queue | Tertiary in the access-changed banner | Pops to the tabs and shows K8 | none | none | K8 shows | — |
| Back to Today | Back IconButton, the system back, or the removed state's button | Pops to K2 | none | none | K2 shows, focus on this visit's row | — |
| Checklist, Photos, Azimuth and tilt (V2) | The V2 rows | Push K10, K11, K12 [06c §4] | `field_kit` and `field_sessions.record` | none | The screen opens | — |

## 8. States

| State | When | Exact copy |
| --- | --- | --- |
| Default, issue visit | visit 1 | Header "Visit · site 0412"; "Due today 09:30 · 3 cells"; reason "Open issue on NR_0412_2"; "Radio view". Map label in section 12. "Test points": "Point 1" · "Not tested" (three rows). "Cells": "NR_0412_1" · "Sector 1 · n78"; "NR_0412_2" · critical Pill "Critical" · "Open issue: PSCell change success. Second day below normal on a busy cell, 17 Nov."; "NR_0412_3" · "Sector 3 · n78". "Test plan": "Standard test"; "Tests" · "Download, upload, latency, web page load"; "Where" · "3 points". "Tests on this visit": "No tests yet." Action bar "Start the tests" |
| Complaint visit | visit 2 | Header "Visit · site 0388"; "Due today 11:00 · 2 cells"; reason "Complaint · Canal Street". Card title "Complaint"; "Canal Street"; "Slow mobile data in the evenings, 15 to 17 Nov"; Mist "Received 17 Nov · 16:45. Customer details are not shown." (masking, P67). "Where" · "2 points" |
| Change visit, validation | visit 3 | Header "Visit · site 0174"; "Due today 14:00 · 3 cells"; reason "Change validation". Card title "Change"; "X2 link repaired on ring R-12"; Mist "CR-2291 · made 18 Nov · 07:00"; "Baseline" · "17 Nov · 15:10 at 4 points, by Hamza Qureshi"; line "Run the same tests at the same 4 points." "Where" · "The baseline's 4 points". Action bar: primary "Run the validation", secondary "Start the tests" |
| Change visit, no baseline | `baseline` null in `validation` | "Baseline" · "None recorded"; line "Field results join the verdict only with a baseline. The validation still records them." (K3-Q3) |
| Change visit, baseline | `.baselineVisit` | Mist "CR-2291 · planned for {day} {month} · {time}"; line "Record the baseline at these points before the change." Action bar "Start the tests"; "Run the validation" hidden (K3-Q3) |
| Route | `.routeVisit` | "Test points" becomes "Route"; one row: "Route · 2.4 km" · "Start and end are marked on the map." "Where" · "Along a route" |
| In progress | `.inProgress` | Points: "Tested 08:12", "Tested 08:24", "Not tested". Tests: "08:05 to 08:28 · Standard test" · "Saved on the phone". Action bar: primary "Finish visit", secondary "Start the tests" |
| Finish Sheet | Finish with untested points | Title "Finish the visit?"; body "{count, plural, one {# point has} other {# points have}} no results: {labels}. The visit is marked finished, and the planner sees what was tested."; buttons "Keep testing", "Finish visit" |
| Finished | `.finished` | Success Banner: "**Finished at 08:36.** Its results upload with the sync queue." The action bar is hidden; "Radio view" stays |
| Loading | the local read is slow | Skeletons: two header lines, the map block, two cards |
| Partial data | `.partial` | Warning Banner: "**The test plan isn't on this phone yet.** Connect to the internet to get it before you start." "Test points": "Points download with the test plan." The start buttons are disabled with "The test plan hasn't downloaded." |
| Map not on the phone | tiles `missing` | Inside the map card, Mist: "The map isn't on this phone. The points are listed below." Sectors and points draw on the plain surface |
| Map too big for the phone | the pack would pass 25 MB for the visit or 300 MB on the phone (FA-15) | Inside the map card, Mist: "The map for this visit didn't fit on this phone. The points are listed below." Nothing else is removed |
| No azimuth | a cell has none | The cell is a circle on the map; its row adds Mist "No azimuth on record" |
| Offline | no connection | Compact neutral Banner: "**Offline.** Radio recording works without signal. Speed tests need a data connection and record "No connection" without one. Results wait on this phone until it syncs." [INV · States "Offline"] |
| Stale | the last download is more than 12 hours old (K2-Q3) | Compact warning Banner: "**Details from {day} {month} · {time}.** They may have changed since." |
| Access changed | as K2 | Compact critical Banner: "**Syncing stopped.** Your access changed. Results stay on this phone." · tertiary "Open the sync queue". Recording stays allowed (K3-Q9) |
| No permission | no `field_sessions.record` or no `record` | The start buttons disabled with "Your role can't record tests. Ask your admin." |
| Removed | `.removed`, or the visit is gone after a download | EmptyState, `calendar-x`: "This visit isn't assigned to you anymore" · "It was removed or given to someone else. Tests you recorded on it stay in the sync queue." · "Back to Today" |
| Error | the local read fails | ErrorState: "Couldn't open this visit" · "The phone couldn't read it. Nothing was lost." · "Try again" |
| iOS (V2) | `platform` `ios` | No "Radio view"; Mist under the Cells card: "Radio readings need an Android phone." [DID · iOS] |
| Success | after "Finish visit" | K2's toast "Visit finished · site 0412" |

Not enough data and waiting for approval do not apply: verdicts are K7's, and nothing on K3 waits for approval. Validation does not apply: K3 has no form.

## 9. Overlays and emails

- The finish confirmation is the phone kit's `Sheet`, not a web overlay. No O ID opens: K3 deletes nothing (O13) and sends nothing outside the company (O6).
- No email. A finished visit reaches K13 and K14 on the web through the sync.

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Compact, 360 × 640 | As in section 4. Two action-bar buttons stack, primary first, when they don't fit side by side ("Run the validation" with "Start the tests" stacks). The map stays 16:9 |
| Standard, 412 × 915 | As in section 4; two short buttons sit side by side, primary at the end |
| Large, 600 and wider | One column, at most 560 wide, centred; the map 16:9 of that column [06c §9] |
| Landscape | One column; the map's height is capped at half the screen's height (computed) so the cards stay reachable; the action bar stays |
| Font scale to 200 % | The title and every line wrap; RuleRows put the value under its label; action-bar buttons stack; map IconButtons stay 48; the Sheet scrolls |

## 11. Motion

- "Fit to the points" and a selected point move the map's camera over the theme's longest duration; with reduce motion, the camera jumps.
- The Sheet slides up over the scrim; with reduce motion, it fades. Banners fade in.
- K4, K5, K6 and K7 open with the native stack push; with reduce motion, a fade [06c §8].

## 12. Accessibility

- `h1` "Visit · site 0412" (`accessibilityRole="header"`); card titles are headers too. The due line reads "Due today at 09:30, Asia/Riyadh time. 3 cells."
- The map is one element: "Map of site 0412 with 3 cells and 3 test points. The same points are listed below." Markers are not focusable; the list is the equivalent. The IconButtons: "Zoom in", "Zoom out", "Fit the map to the test points".
- Point rows: "Point 1, not tested". Cell rows: "NR_0412_2, sector 2, n78. Critical. Open issue: PSCell change success. Second day below normal on a busy cell, 17 November."
- A disabled start button stays focusable; its reason is in its accessible hint.
- The Sheet traps focus, starts on its title, and "Keep testing" is the back gesture's action.
- Focus order: back, "Radio view", title, banners, reason card, map controls, points, cells, plan, tests, the action bar.
- Targets 48 with 8 between; severity is an icon and a word; AA in both themes, checked in Daylight in sunlight [06c §8].

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (jest-expo and Testing Library, unless marked Maestro) |
| --- | --- | --- |
| 1 | Visit 1 shows the site, due time, 3 cells with NR_0412_2's critical issue, the 3 points on the map and in the list, and the plan | "K3 shows the site, cells, open issue, points and plan" |
| 2 | Visit 2 shows the complaint's place, window and time, with no customer details | "K3 shows the complaint behind a visit" |
| 3 | Visit 3 shows the change, its reference and baseline, with "Run the validation" first | "K3 shows the change behind a visit" |
| 4 | "Start the tests" opens K5 and "Run the validation" opens K7; the latter only on a change in its validation phase | "K3 opens the tests and the validation" |
| 5 | "Radio view" shows on Android only; iOS shows its line | "K3 links the radio view on Android only" |
| 6 | The whole screen works offline, and the map without tiles still draws points and sectors; the offline banner says radio recording works without signal and speed tests record "No connection" | Maestro: "K3 works with no signal" |
| 7 | A route shows as a line and one row | "K3 shows a route visit" |
| 8 | "Finish visit" appears once a test is saved, asks only when a point is untested, and returns to K2 with the toast | "K3 finishes a visit" |
| 9 | Partial, stale, removed, error and no-permission states show their copy; the start buttons say why they are disabled | "K3 shows its states" |
| 10 | The map's label, the point and cell rows read as written; targets are 48 | "K3 meets its accessibility checks" |
| 11 | Compact (360 × 640), standard (412 × 915), large and landscape, and font scale 200 %, behave as section 10 | Maestro: "K3 at the phone sizes" |

**Before the V1 build:**
- **K3-Q1 (user) · Where "Finish visit" lives.** The wireframe draws it on Results [DID · Wireframe; Screen map "finish the visit"], while the inventory gives K6 "Save, run again" [INV · K6]. Options: (a) K3, as this spec decides: the one screen that sees all of a visit's tests; K6 links back; (b) K6, as drawn; (c) both. Recommendation: (a).
- **K3-Q2 (user) · Finishing with untested points.** Options: (a) the Sheet asks, then finishes; (b) no question; (c) blocked until every point has results. A finished visit is not reopened on the phone; a planner assigns a new one. Recommendation: (a).
- **K3-Q3 (user) · Baseline visits.** The baseline is recorded "before the change" [PLAN · Validating a change, step 2]. Options: (a) "Start the tests" on a visit in its `baseline` phase, the API marking the session as the baseline; (b) K7 in a baseline form. Recommendation: (a), to be agreed with K5's and K7's specs.
- **K3-Q4 (user) · Other tests on a validation visit.** Keep "Start the tests" as the secondary action, or show "Run the validation" alone. Recommendation: keep it: a validation visit may also need a test elsewhere.
- **K3-Q8 (architect) · Finishing a visit.** No source names its write, its capability or the visit states. Recommendation: an append-only finish event under `visits.finish` (FE) or the item's `allowed_actions`; the server applies it unless the visit was removed, since the server wins on visit details [DID · Offline and sync].
- **K3-Q9 (user) · Recording after access changed.** Options: (a) recording stays allowed and results wait; (b) blocked until "Check again" succeeds. Recommendation: (a). ADR 0010 (FA-10): a role change does not revoke the phone; deactivation and an ended membership do, and measurements are never refused because of a reassignment or a re-enrolment (rule 23), which supports (a).

**Settled by ADR 0010 (20 Nov 2026):**
- **K3-Q5 · ADR 0010 (K3-Q5):** (a); the field module composes the summary from an allow-list, with no KPI figures, under `visits.read`. A field engineer's `field_sessions.read` is limited to their sessions and assigned visits as a query scope (02b §4).
- **K3-Q6 · ADR 0010 (K13-Q6):** (a); `field.visit` gains `kind` and `reason`, with the change link only.
- **K3-Q7 · ADR 0010 (FA-15):** one pack file per visit area through one signed address: radius 2 km, zoom 12 to 16, 25 MB a visit, 300 MB a phone; pruned 7 days after the visit is synced.

**For a later step:**
- Contract (step 2.5): the visit's `cells`, `open_issue`, `complaint`, `change`, `plan` and `allowed_actions`; the finish write.
- Phase 7: MapLibre's offline API and its version, checked against its documentation and recorded in ADR 0006; the `MapPanel` phone form in the kit gallery.
- Fixtures: D9's R-12 change row names no literal ID for visit 3 to copy [D9 §6; D10 §6]; D9 now says its seeded cells include NR_0412_1 to NR_0412_3 and NR_0174_1 to NR_0174_3 (K13-Q11); visit 2 has 2 points here and in K13; `.routeVisit` is a variant for the route mode, not a shared visit.

**Settled in the group review (main thread, 20 Nov 2026):**
- The complaint behind visit 2 is at Canal Street, not Harbour Road; its window, time and summary are proposed here.
- Visit 3 is at 4 points, with D10's `verificationWithField`; its baseline has the same 4 points.
- The standard test has four tests: download, upload, latency and the web page load.
- The cells of Site 0412 carry PCIs 225, 226 and 227 in `visitsFixtures`.
- The offline banner says radio recording works without signal and speed tests record "No connection" without a data connection.
- "Start the tests" is the button's name everywhere; the wireframe's "Start session" is not used.
