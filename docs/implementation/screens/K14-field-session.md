# K14 · Field session

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5. **Inferred**, **proposed** and **decision** mean what they mean in 02; "confirmed" marks what a source names.

## 1. Identity

| | |
| --- | --- |
| ID and name | K14 · Field session [INV · K14] |
| Route | `/w/[workspaceId]/field-sessions/[sessionId]`, route group `(app)`, inside the app frame (C1) [06b · K14]. Query, **inferred**: `?view=table` for the map's table view; `?point=` for the selected point |
| Release | V1, flag `field` [06b · Flags]. With the flag off the route is Page not found (A9) [06 §8]. The change validation card and "Open the change" also need `changes` (V1) |
| Label | confirmed [INV · K14; DID · What the app records; PLAN · Validating a change, step 4; MP 4, maps]. The session reads, the upload state, the verdict's link to a session, the export and its format are **inferred** or **proposed**, each marked below |
| Can see it | `field_sessions.read`: Readers (WA, MG, RV, EN, VW) [07b · 4]. A field engineer sees the sessions of visits assigned to them (**inferred** from `visits.read`'s rule and "see assigned cells and visits" [ARCH · Roles]); another session is A8, as D5 does for a cell not assigned. A care agent gets A8 |
| Can act on it | Download the results: `field_sessions.export`, Engineer [07b · 4] (K14-Q2), with `export` in `allowed_actions` [F3]. Open the change (D10): `changes.read` with `changes` [06b · K14]. Open the change's other session: `field_sessions.read`. Back to the visits (K13): `visits.read`. Pan, zoom, pick a point, switch the view: anyone who can see it |

## 2. Reference

Not designed. It follows "Detail and evidence · D4 Issue analysis" [patterns · D4]: board `reference/extracted/boards/d4-issue-analysis.html`, screenshots `reference/screenshots/d4-issue-analysis--midnight.png` and `--daylight.png`.

- The header with breadcrumbs and a meta line, the main column (600) and the side column (340) are D4's [patterns · D4].
- The map is D6's proposed `MapPanel` in a `session` form (section 5), with D6's buttons, attribution and failure copy [D6 §4, §8].
- The change validation card is a compact form of D10's Verdict card and its "Field results at the same points" table [D10 §4, §8].
- The tables are D4's compact tables; rows become cards on phones [board tables].

## 3. Purpose, entry points and exits

Show one recording run from a phone: where it measured, at points or along a route; the test results and the radio readings at each place; and, for a change validation, the verdict it joins; so an engineer can download the results or open the change [INV · K14].

- **What a session holds.** Serving and neighbour cells (PCI, NR-ARFCN, TAC, cell ID); NR SS-RSRP, SS-RSRQ and SS-SINR; LTE RSRP, RSRQ and RSSNR; place and accuracy; download, upload, latency and jitter against the workspace's LibreSpeed server; web tests; the phone's model and OS. No IMSI, IMEI or phone number is ever read [DID · What the app records; PLAN · Build and distribution].
- **From the server's side.** The phone uploads the session, then its samples in batches, then its results, each with a UUIDv7, so a retry never adds a row twice [DID · Offline and sync; 06c §6]. A session can be partly here while the phone has no signal; the page says so and never shows a gap as zero (inferred).
- **The verdict.** The phone records and the API judges [06c §1]: "Field results at the same test points join the verdict when they exist" [DID · Before-and-after statistics]. The verdict and its windows are D10's.
- **Entry points.** K13's session rows; D10's "Open session" [D10 §7]; the address typed.
- **Exits.** The crumb "Field visits" (K13 at the session's day); "Open the change" (D10); the change's other session (K14).
- **Frame.** Current rail area: Field visits.

## 4. Layout

Inside C1; main at most 1180 wide, 20 at the top under breadcrumbs, regions 20 apart [patterns · shell; 05 §6.1].

1. **Page header with breadcrumbs** [patterns · Page header]: crumbs "Field visits › Site {code} · {day}"; the title "Site {code} · {plan}" with the upload pill beside it; the Mist meta line; at the end, secondary "Open the change" (a change validation only), then primary "Download the results".
2. **Banners**, full width, only when they apply: the session still arriving.
3. **Body**: a row that wraps, gap 16, aligned to the top, as D4.
   - **Main column**, `flex: 2 1 600px`, a stack with gap 16:
     - **Map card**, no padding, `overflow-hidden`: a head row (padding 14 × 18) with the title, a Mist line and the "Map" · "Table" SegmentedControl (`?view=`); then the map, with its buttons stacked at the inline end and the attribution at its foot, or the table view in its frame. The NSA banner sits under the head row when it applies.
     - **Results card**, a compact table in a card frame: for points, one row per point; for a route, one row per test.
   - **Side column**, `aside`, `flex: 1 1 340px`, a stack with gap 16:
     - **Change validation** card (only for a session linked to a change), padding 18 × 20, gap 14: the title and the verdict pill; label and value lines; the compact before-and-after table for this session's points; tertiary "Open the change".
     - **About this session**: padding 18 × 20, gap 10: label and value lines.

## 5. Components

- **Kit.** PageHeader with Breadcrumbs, Card, SegmentedControl, Table (compact, VisuallyHidden captions), Pill (success, neutral, critical, outline), Button (primary, secondary, tertiary, tertiary small), IconButton, Link, Banner (info, critical; compact), Tooltip, Toast, `NotEnoughData`, EmptyState, ErrorState, LoadingState, Skeleton, VisuallyHidden, `ActionButton`, `Gate`, `SectionBoundary` round each card [components; 05 §10; 06 §8, §14].
- **Proposed: `MapPanel`, `session` form** (extends D6's proposal in `components/data-viz` [D6 §5]):
  - Purpose: one session's places on the self-hosted base map.
  - Form: points as numbered markers in `primary` with the number in `on-primary`, since a point carries no status; a route as a `primary` line with "Start" and "End" markers; the site's cells as sectors at their azimuth in neutral (`surface-3` fill, `border-strong` stroke), never a status colour; the selected point ringed in `primary`, as D6's selected site. Buttons as D6: zoom in, zoom out, pan four ways, and "Fit to session".
  - Variants: `session-points`, `session-route`. Extends the Cards board's panel and D6's `MapPanel`; geometry in the chart TypeScript object, as D6 (D6-Q3). No new token value.
- **Moved under P39 (proposed).** D9's `ChangeVerdictPill` moves to `components/`, since `changes` and `field` both show it [D9 §5].
- **Code home.** Feature `field` [06 §2.2]: `components/field-session-view.tsx`, `session-header.tsx`, `session-map-card.tsx`, `session-places-table.tsx`, `session-results-card.tsx`, `session-validation-card.tsx`, `session-facts-card.tsx`; `services/field-sessions-service.ts` (`get`, `track`, `samples`, `export`; `.mock.ts`, `.http.ts`); `store/field-session-store.ts` keyed by session in the workspace's registry [06 §6.3]; hooks `use-field-session.ts`, `use-field-session-query.ts` (nuqs parsers), `use-session-export.ts`. Copy in `field`. MapLibre loads only with the map [06 §16].

## 6. Data

Paths sit under `/v1/workspaces/{workspaceId}`. The source names `POST /sessions`, `POST /sessions/{id}/samples` and `POST /sessions/{id}/results` for the phone [DID · Endpoints]; the reads below are **inferred**:
- `GET /sessions/{sessionId}`: the session, its visit, points, results and validation;
- `GET /sessions/{sessionId}/track`: a route's line, simplified by the API, with its distance;
- `GET /sessions/{sessionId}/samples?limit=50&cursor=`: a route's readings for the table view.

Fixtures in `features/field/mocks/field-sessions.fixtures.ts` and `route-samples.fixtures.ts`, on K13's shared visits; values are **proposed**, and readings come from faker on the fixed seed. The phone is J16's sample ("Pixel 8", "Android 14", "1.2.0"). The clock is the web's `lib/mock/clock.fixtures.ts` · `clockFixtures.referenceMorning` (18 Nov 2026 · 08:40 Asia/Riyadh), with `.afternoon` (18 Nov 2026 · 15:00) and `.afterWindow` (21 Nov 2026 · 08:40) added for the validation scenarios, the same names as the phone's. Site 0174's four points hold the figures of K7 §6 (point 1 before the change: download 96.4 Mbps, upload 18.2 Mbps, latency 34 ms, web page load 2.8 s), which D10's `verificationWithField` takes too.

| Fixture | Recorded | Visit | Places | Upload | Change |
| --- | --- | --- | --- | --- | --- |
| `sessionBaseline0174` (default) | 17 Nov 2026 · 15:10 to 15:52, Hamza Qureshi | Site 0174 · Change validation | 4 points | complete, 17 Nov · 16:04 | R-12, before the change; waiting for the window to 21 Nov · 07:00 |
| `sessionAfter0174` | 18 Nov 2026 · 14:05 to 14:48, Hamza Qureshi | Site 0174 · Change validation | the same 4 points | complete | R-12, after the change; D10's `verificationWithField`, Passed, judged 21 Nov · 07:05 (K14-Q9) |
| `sessionRouteRiverside` | 17 Nov 2026 · 10:05 to 10:41, Omar Example | Site 0227 · Complaint · Sector 7, Riverside | route, 3.4 km, 612 samples, 3 tests | complete | none |
| `sessionArriving0233` | 18 Nov 2026 · 08:04 to 08:31, Omar Example | Site 0233 · Complaint · Station Square | route | arriving: 412 samples and 1 result so far, last data 08:36 | none |

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Session | `{ id, started_at, ended_at, test_plan { id, name }, where }`; `where` `points` or `route` | — | "17 Nov 2026 · 15:10 to 15:52 Asia/Riyadh" | `GET /sessions/{id}` (**inferred**) | `sessionBaseline0174` |
| Visit | `{ id, day, kind, reason, site { code, lat, lon, cells[] } }` | degrees | the crumbs and "Visit" in About | `.visit` (a session belongs to a visit [DID · Table catalogue]) | the K13 visits |
| Site cells | `{ name, band, azimuth_deg or null }[]` | degrees | sectors on the map | `.visit.site.cells` (**inferred**; `azimuth_deg` [DID · Network]) | NR_0174_1 to NR_0174_3 at 30°, 150° and 270° (**proposed**) |
| Field engineer | `{ id, display_name }` | — | "Hamza Qureshi" | `.recorded_by` (**inferred**) | as above |
| Phone | `{ model, os, app_version }` | — | "Pixel 8 · Android 14"; "1.2.0", tabular | `.device` [DID · What the app records; 04b `field.device`] | as above |
| Upload | `{ state, samples_received, results_received, last_received_at }`; `state` `complete` or `arriving` | samples, results | the pill; "412 samples and 1 result so far, last data 08:36" | `.upload` (**inferred**; what makes a session complete is FA-12) | `sessionArriving0233` |
| Points | `{ id, number, lat, lon, accuracy_m, at, serving }[]`; `serving` `{ cell { id, name } or null, rat, pci, band, rsrp_dbm, rsrq_db, sinr_db }` | degrees, m, dBm, dB | "Point 1"; "24.7012, 46.6620", four places; "±6 m"; "NR_0174_2 · PCI 311 · n78"; "−94 dBm", "−11.5 dB", "9.0 dB", with a true minus; missing: "—" with its reason | `.points` (**inferred** from [DID · What the app records]) | four points |
| Results | `{ point_id or null, test, value or null, unit, jitter_ms, at, lat, lon, failure }[]`; `test` `download`, `upload`, `latency`, `web` | Mbps, ms, s | "96.4 Mbps", "34 ms", "4 ms", "2.8 s", tabular; a failed test "—" with "The test didn't finish" | `.results` [DID · Table catalogue, `field.test_result`; ARCH · Integrations, LibreSpeed]; what a web test measures is K5's [06c §7] | as above |
| NR reporting | enum `full`, `anchor_only` | — | the NSA banner | `.nr_reporting` (**inferred**: "many phones in NSA mode report only the LTE anchor" [DID · What the app records]) | `sessionRouteRiverside` (`anchor_only`) |
| Route | GeoJSON LineString with times; `distance_m`; `sample_count` | km; samples | "3.4 km · 612 samples" | `GET /sessions/{id}/track` (**inferred**) | `trackRiverside` |
| Route samples | page of `{ at, lat, lon, serving }` | as Points | the table view, 50 a page [DID · Conventions] | `GET /sessions/{id}/samples` (**inferred**) | `samplesRiverside` |
| Validation | `{ change { id, summary, ticket_ref }, phase, verdict_state, window_end, verification { id, verdict, decided_at } or null, other_session { id, started_at, recorded_by } or null, points[] }` or null; `phase` `before` or `after`; `points[]` as D10's `{ name, test, before, after, difference, unit }` | as each test | the change validation card | `.validation` (**inferred**: `field_result` holds "the same test points before and after" [DID · Workflow]; its session links are D10's inference [D10 §6]) | `sessionBaseline0174` (waiting); `sessionAfter0174` (Passed, D10's four points) |
| Allowed actions | `export` | — | `ActionButton` | `.allowed_actions` [F3] | `export` for the engineer |
| Tiles | vector tiles, one style per theme | — | the base map; "© OpenStreetMap contributors" [ARCH · Licences] | the self-hosted tile service with signed URLs [ARCH · Integrations, Map tiles; 06 §10] (D6-Q5) | a local style with no tiles, in tests |
| Zone, capabilities, flags | IANA zone; `Capability[]`; flags | — | the zone in the meta line and every time | `GET /v1/me` [0009 · /v1/me] | `lib/session/mocks/me.fixtures.ts` · `meFixtures.engineer` ("Asia/Riyadh"), `meFixtures.fieldEngineer`, `meFixtures.viewer` |

**Download** (**proposed**, K14-Q1): `GET /sessions/{sessionId}/export?format=xlsx` returns an Excel workbook named `cellscribe-session-site-0174-2026-11-17.xlsx`, with three sheets: "Points and results" (one row per point and test, with the radio readings taken at the same moment), "Samples" (every radio sample, neighbours included) and "About" (session, phone, app version, test plan, time zone). The API records an audit event, as other exports do [02b · P68, P83] (inferred). Fixture `sessionExportFile`, a small workbook built by the mock.

Scenarios [06 §7]: default `sessionBaseline0174`; partial `sessionArriving0233`; slow; error (503); no permission (403); not found (404). Feature scenarios: `sessionAfter0174` with each of D9's verdict states (Passed, Failed, Not enough data, Checking); `sessionRouteRiverside`; `sessionArrivingEmpty` (nothing yet). Tile failure and no WebGL through test doubles, as D6. Empty, stale and validation do not apply.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Download the results (the inventory's) | Primary "Download the results" | `GET …/export?format=xlsx`; the button shows its loading state; the browser saves the file | `field_sessions.export`, and `export` in `allowed_actions` | none: a file for the person, nothing sent | Toast "Results downloaded · Site {code}, {day}"; while arriving, "Results downloaded · what has arrived so far" | Alert toast "Couldn't download the results" with "Retry"; 429: alert toast with the wait |
| Open the change (the inventory's) | Secondary "Open the change" in the header, or tertiary in the card | Opens D10 [06b · D10] | `changes.read`, with `changes` | none | D10 opens | Hidden with the flag off; disabled with its reason without the capability |
| Open the other session | "Open session" on the "Before the change" or "After the change" line | Opens K14 for it | `field_sessions.read` | none | That session opens | Disabled with its reason |
| Switch the view | SegmentedControl "Map" · "Table" | Sets `?view=table`, or drops it | anyone | none | The table replaces the map; "Showing the table" in the live region | — |
| Pick a point | A marker, a row in the table view, or a row in Results | Sets `?point=`; the map eases to it and rings it; its rows are marked `aria-selected` | anyone | none | The live region says "Point {n}: download {value}, RSRP {value}" | — |
| Zoom, pan, fit | The map's buttons; the arrow keys, + and − on the focused map | The camera moves | anyone | none | The map moves | — |
| Show more | Tertiary small under the route samples | The next 50 with the cursor | anyone | none | Rows added; focus stays | Inline "Couldn't load more readings." with "Retry" |
| Back to the visits | The crumb "Field visits" | K13 with `?day=` the session's day | `visits.read` | none | K13 opens | — |

A disabled action stays focusable (`aria-disabled`) and shows its reason on hover and focus [06 §8; 0009 · C13].

## 8. States

| State | When | Exact copy |
| --- | --- | --- |
| Default, points | `sessionBaseline0174` | Crumbs "Field visits › Site 0174 · 17 Nov". Title "Site 0174 · Standard test", pill "Uploaded" (success, check). Meta "17 Nov 2026 · 15:10 to 15:52 {zone} · Hamza Qureshi · 4 points". Buttons "Open the change", "Download the results". Map card "Where it was measured" · "4 points"; switch "Map", "Table"; buttons "Zoom in", "Zoom out", "Pan north", "Pan south", "Pan west", "Pan east", "Fit to session"; attribution "© OpenStreetMap contributors". Table view caption "Places and radio readings"; headers "Point", "Time", "Place", "Accuracy", "Serving cell", "RSRP", "RSRQ", "SINR". Results "Results" · Mist "Against the workspace's speed-test server."; caption "Test results by point"; headers "Point", "Download", "Upload", "Latency", "Jitter", "Web page load". About lines "Visit", "Field engineer", "Phone", "App version", "Test plan", "Recorded", "Uploaded" |
| Route | `sessionRouteRiverside` | Meta "… · Omar Example · 3.4 km route". Map card Mist "Route, 3.4 km · 612 samples"; markers "Start", "End". Table caption "Radio readings along the route"; headers "Time", "Place", "Serving cell", "RSRP", "RSRQ", "SINR"; footer "Showing {shown} of {total} readings" · "Show more". Results caption "Tests along the route"; headers "Test", "Time", "Place", "Result" |
| NSA phone | `nr_reporting` is `anchor_only` | Compact info banner in the map card: "**This phone reports only the LTE anchor in NSA mode.** NR readings show a dash where it gave none." |
| Missing values | per value | "—" with its reason in a Tooltip and VisuallyHidden text: "Not reported by this phone", "The test didn't finish", "No location fix", "Not uploaded yet" [05 §4.3] |
| Validation, waiting | `sessionBaseline0174` | Card "Change validation" with pill "Waiting for the window". Lines "Change" · "CR-2291 · X2 link repaired on ring R-12"; "This session" · "Before the change"; "After the change" · "No session yet", or "{day}, {name}" with "Open session". Mist "CellScribe judges this change on 21 Nov 2026 · 07:00 {zone}." Tertiary "Open the change" |
| Validation, judged | `sessionAfter0174` | Pill "Passed", "Failed" or "Not enough data" (D9's pills). Lines "This session" · "After the change"; "Before the change" · "17 Nov, Hamza Qureshi" with "Open session"; "Judged" · "{day} · {time} {zone}". Caption "These points before and after"; headers "Point", "Test", "Before", "After", "Change". Failed: compact critical banner "**This change failed.** Its rollback plan is on the change." Not enough data: `NotEnoughData`, "Not enough data" · "The reasons are on the change. CellScribe does not guess." |
| Validation, checking | the verdict being computed | Pill "Checking" · "Comparing before and after. The verdict shows here when it is ready." |
| Partial data | `sessionArriving0233` | Pill "Arriving" (neutral, `refresh-cw`). Info banner, the data-health strip's form [05 §11]: "**This session is still uploading from the phone.** {samples} samples and {results} results so far, last data {time}. The map and the results fill in as the rest arrives." |
| Nothing yet | `sessionArrivingEmpty` | In the map card, the Cards board's form: "Nothing from this session has arrived yet" · "The phone uploads it when it has signal. It keeps 7 days of sessions." "Download the results" is disabled with that reason |
| Loading | first load (slow scenario) | The meta line, the map's block, four result rows and the About lines in skeleton; `aria-busy="true"` |
| Error | the session read fails (error scenario) | In the main column: critical icon and "Couldn't load this session" · the shared cause line and "Nothing was lost." (06 §9) · "Reference {traceId}" · "Retry". The route fails: "Couldn't load the route." with "Retry" in the map card; the results keep working |
| Map failed | the tiles fail, or no WebGL | In the map card: "Couldn't load the map. The table shows every place." or "This browser can't draw the map. The table shows every place." The view switches to the table |
| Not found | 404, a session of another workspace, or the flag off | Page not found (A9) in place [07 §5] |
| No permission | no `field_sessions.read`, or 403 (a field engineer's session not assigned) | Access denied (A8) in place. Without `field_sessions.export`, "Download the results" is disabled with the reason from `required_roles`, such as "Engineers download field results" |
| Success | downloaded | The toast of section 7 |
| Rate limited | 429 | Alert toast: "Too many requests. Try again in {seconds} seconds." |

Empty, Stale, Validation, Waiting for approval and Offline do not apply: a session exists or is not found, its age is shown by its upload, there is no form, nothing waits for approval, and offline is the field app's state [06 §9].

## 9. Overlays and emails

- No overlay of its own: the download is one file, as E6's Excel (K14-Q1). O14 at the root; the frame's O1 to O4 (C1).
- O4's help (**proposed**): "A field session is one recording run from a phone. The map shows where it measured, and the tables give every reading. For a change, the verdict joins these results with the KPIs before and after."
- **Emails.** None.
- **Live updates.** The store reloads on mount, when the events store reports new data for this session while it is arriving, and when a verification finishes for its change; event names are fixed with the contract [06 §6.5]. Old data stays on screen while it reloads.

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The columns that hold lists, tables, charts and grids take the room; side columns, forms, menus and dialogs keep their desktop width |
| Desktop, 1280 and up | The two columns side by side (they need 956); the map at the height proposed with D6 (D6-Q3) |
| Laptop, 1024 to 1279 | The icon rail; at 1024 the side column wraps under the main column |
| Tablet, 768 to 1023 | The menu sheet; padding 24 [02 · DS4]; the tables scroll inside their frames [05 §6.2]; targets 44 on coarse pointers [02 · DS5] |
| Phone, under 768 | The bottom bar; padding 16. The header buttons stack under the meta line at full width, "Download the results" first. The map takes D6's phone height and pans with two fingers, so one finger scrolls the page (MapLibre's cooperative gestures; inferred). Rows become cards [board tables]: "Point 1 · 15:14" then "Download 96.4 Mbps · Upload 18.2 Mbps · Latency 34 ms", then "NR_0174_2 · RSRP −94 dBm" |

## 11. Motion

- The page-change preset (fade, 8 px rise, `--dur-panel`) [06 §4]; reduced motion: fade.
- The map's camera eases to a picked point, or on "Fit to session", over `--dur-panel`, as D6; reduced motion: it jumps. Zoom and pan buttons move it without easing. The view switch swaps without motion.
- Arriving data and a new verdict appear without motion. Toasts slide over `--dur-panel`; reduced motion: fade. Skeletons pulse, still under reduced motion.

## 12. Accessibility

- `main` holds an `h1` with the title; the upload pill sits beside it with its word. The breadcrumbs are a `nav` named "Breadcrumb". Cards carry `h2`s; the side cards sit in an `aside` named "About this session".
- **Map.** The canvas is named "Map of the session at Site {code}: {n} points" or "…: a route of {distance} km", and pans and zooms from the keyboard when focused. Every drag has a button [WCAG 2.5.7]. Markers are buttons named "Point {n}", in point order. The table view holds every place and reading, so nothing lives only on the map [06 §10]. The attribution link takes focus.
- **Tables.** Captions, `th scope="col"`, the point as the row header; tabular figures with their units and a true minus; a dash carries its reason in VisuallyHidden text. Pills are an icon and a word [MP 6.11].
- One polite live region announces the picked point, the view and the download; it announces "This session has finished uploading." once, not each batch. Failures use `role="alert"`.
- Keyboard order: the header's buttons, the view switch, the map and its buttons (or the table), the results, the side cards. A disabled button stays focusable and exposes its reason through the tooltip and `aria-describedby`.
- `--focus-ring` on every control; AA in both themes; the markers and the route at 3:1 against the tiles (D6-Q5); cards turn solid under reduced transparency or solid surfaces (P43).

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | With `field` off, or for an unknown session, the page is A9 | "K14 is not found with the flag off or for an unknown session" |
| 2 | The baseline shows four numbered points on the map and the same four in the table view, with place, accuracy, serving cell and readings with units | "K14 shows a session's points on the map and in a table" |
| 3 | Results show download, upload, latency, jitter and web page load per point, a missing value as a dash with its reason | "K14 shows the results by point" |
| 4 | A route session draws its line and pages its readings in the table view | Playwright: "K14 shows a route session" |
| 5 | A session still arriving shows the banner, the "Arriving" pill and dashes for what has not arrived | "K14 shows a session still uploading" |
| 6 | The change validation card shows waiting, judged and checking states, and links to the other session and to D10 | "K14 shows the verdict the session joins" |
| 7 | "Download the results" fetches the workbook once; without `field_sessions.export` it is disabled with a reason | "K14 downloads the results"; "K14 explains the disabled download" |
| 8 | Picking a point in the table rings it on the map and sets `?point=` | Playwright: "K14 picks a point from the table" |
| 9 | A tile failure switches to the table with its copy | "K14 keeps the table when the map fails" |
| 10 | A field engineer gets A8 for a session not assigned to them | Playwright: "K14 shows access denied for another engineer's session" |
| 11 | Loading, error, not found and no-permission states show their copy | "K14 shows its states" |
| 12 | MapLibre loads only on this page's map | Playwright: "K14 loads the map library on demand" |
| 13 | Under 768 the map pans with two fingers and rows become cards | Playwright: "K14 fits a phone" |
| 14 | No serious or critical axe violation in both themes at 1440, 1024 and 390, in each view | Playwright: "K14 passes accessibility checks in both themes" |

**Before the V1 build:**

- **K14-Q1 (user) · The download's format.** No source names it. Options: (a) an Excel workbook at once, as E6's "Download Excel", with the three sheets above; (b) O9 with Excel or CSV; (c) also GeoJSON or KML for mapping tools. Recommendation: (a); CSV and KML later on request.
- **K14-Q2 (user) · Who downloads.** 07b gives `field_sessions.export` to Engineers only, so managers, viewers and field engineers see the page but cannot download. Recommendation: keep.
- **K14-Q3 (user) · Colouring a route.** Options: (a) one colour, with the readings in the table; (b) coloured by RSRP bands, which needs cut-offs and a palette no source gives. Recommendation: (a) in V1.
- **K14-Q6 (architect) · Map tiles.** Joins D6-Q5: tiles for SaaS, self-hosted and air-gapped installs, and the markers and sectors over them at 3:1. ADR 0010 answers the phone's packs only (FA-15), not the web's tiles.

**Settled by ADR 0010 (20 Nov 2026):**
- **K14-Q4 · ADR 0010 (K13-Q9):** one session read; the track is simplified on the server (10 m, at most 2,000 points); an arriving session is `receiving` with the expected count the phone sends first, then `complete` when the counts match (FA-12).
- **K14-Q5 · ADR 0010:** a session carries `visit_id` and a `phase`; a verdict records the result IDs it used; retests append, and the latest valid result per point and phase counts.

**For a later step:**

- **K14-Q7 · Contract (step 2.5).** The read and export paths (`/sessions` as the source, or `/field-sessions` as the web route); the export's audit event; the event names.
- **K14-Q8 · Kit (step 2.3).** `MapPanel`'s `session` form joins the gallery with D6's; `ChangeVerdictPill` moves to `components/` under P39.
- **K14-Q9 · Fixtures.** D10's `changePassed` is judged on 21 Nov 2026 · 07:05, after the fixture clock of 18 Nov · 08:40, and `sessionAfter0174` is recorded at 14:05 that day. The group review sets the R-12 change to "Waiting for the window" at the clock and runs the judged scenario on a later clock: `sessionAfter0174` with the waiting state on `clockFixtures.afternoon`, and with the judged states on `clockFixtures.afterWindow`.

**Settled in the group review (main thread, 20 Nov 2026):**
- Site 0174's validation of CR-2291, "X2 link repaired on ring R-12", has four points, as D10's `verificationWithField`; K14's examples now use K7's figures for those points. D10 lists no figures, so K7's are proposed (see K7 §6).
- The standard test's four tests are the columns of the results: download, upload, latency and the web page load.
- The web's `clockFixtures` gain `afternoon` and `afterWindow`, named as the phone's.

**Built in batch 3.8** (7 Dec 2026), on mock data behind its flag:

- Choices made while building and points still open: [notes](../reviews/3.8/notes.md); the endpoints: [contract](../reviews/3.8/contract.md).
- Decisions that wait for approval: P261 to P269 (02c §21).
