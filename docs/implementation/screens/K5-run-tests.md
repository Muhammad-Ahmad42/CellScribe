# K5 · Run tests

Step 1C, group K · 20 Nov 2026. A phone spec in the form of [06c §9](../06c-field-app.md). Sources in brackets use the tags of 06 and 06c; FA-n are 06c §11's open points. **Inferred**, **proposed** and **decision** mean what they mean in 02. The session's model, the state pills, `Reading` and `ActionBar` are K4's (K4 §3, §5).

## 1. Identity

| | |
| --- | --- |
| ID and name | K5 · Run tests [INV · K5] |
| Route | `/(app)/visits/[visitId]/tests`, in the `(app)` stack, with no tab bar; guard: device token [06c §4]. Query (**proposed**): `?point={pointId}` selects a point, used by K6's "Run again" |
| Release | V1, flag `field` [06c §4]. The iOS app (V2) runs the tests without the radio strip [DID · iOS; PLAN · Phasing] |
| Label | confirmed [INV · K5; PLAN · Field app, What it does; ARCH · Integrations; DID · Screen map, What the app records]. What the web test measures, the order and durations, the rule on losing signal, the distance warning and all copy are **proposed** |
| Can see it | A field engineer with an enrolled phone, on a visit assigned to them: `visits.read`, assigned only [07b · 4] |
| Can act on it | Start, stop, stop the session: `field_sessions.record`, field engineer [07b · 4], and `record` in the visit's `allowed_actions` [F3; K3 §1], read from `GET /v1/devices/me` and the visit, and kept for offline use [06c §5.4] |

## 2. Reference

No board exists for the phone [06c §9]. K5 follows the DID wireframe's middle screen in `docs/sources/markdown/media/database-and-interface-design/image4.png`: the title "Running: standard test", the line "Serving: NR_0412_2 · SA", the readings, "Neighbour cells", the line "Download test running" over its progress bar, and the outlined "Stop session" at the foot. K5 keeps the title, the serving line, the running test with its progress, and an outlined stop. The readings shrink to a strip that opens K4, where the neighbours stay. Live values replace the bars [DID · Wireframe].

## 3. Purpose, entry points and exits

Run the visit's saved script at each test point or along a route, against the workspace's LibreSpeed server, with live progress, while the session records the radio [INV · K5; PLAN · What it does: "Runs a saved script (download, upload, latency, web load) at fixed points or along a route, with serving and neighbour cells logged throughout"].

**The tests.**
- **Download and upload:** throughput in Mbps. **Latency:** in ms, with jitter in ms [ARCH · Runtime services, LibreSpeed; DID · What the app records]. All three run against the workspace's LibreSpeed server, over HTTPS with its session token [ARCH · Integrations], the same server before and after a change [DID].
- **Web page load (proposed, K5-Q1):** the time to load one fixed test page, its HTML and every file it links, from the same server, from the first request to the last byte, with the phone's cache bypassed, in seconds. It shows how a typical page feels, and it repeats exactly before and after a change. D10 already shows it as "Web page load" in seconds [D10 §6].
- **Order (proposed):** latency, download, upload, as LibreSpeed runs them by default (checked in Phase 7), then the web page.
- **Durations** come from the plan, "a reusable test script" [04b · `field.test_plan`], whose fields no source gives. The standard test (proposed fixture) runs all four, since the plan's saved script is "download, upload, latency, web load" [PLAN · What it does]: 10 pings; download 15 s; upload 15 s; one page load, at most 30 s. K3's fixture lists the same four (K5-Q10, settled).

**Points or a route** [INV · K5; PLAN]:
- **Points.** The visit's points in order. At each, the engineer taps "Start tests" and the script runs once. The phone records where it ran, how accurately, and how far that is from the planned point.
- **Route.** "Start the route" runs the script again and again while the engineer moves, until "Stop the route". Each run is a cycle, placed where it started.

**Entry points.** K3's "Start the tests" (K3 §7), after which K5 starts the session as it opens; K7's "Run the validation", on a visit whose points are the baseline's; K6's "Run again" with `?point=`; the recording notification.

**Exits.** "Open radio view" (K4); "Stop session" (K6); back to K3, where the session and any running test go on, and the notification says what runs (**proposed**).

## 4. Layout

Theme values in dp [06c §8, §9]. One column, inside the safe areas.

1. **Header** (`PageHeader`, phone form), 56 high: back; the title "Running: {plan}" while a test runs, otherwise "{plan}"; the subtitle "Serving: {cell} · {mode}"; the state `Pill` at the end.
2. **Scrolling body**, padding 16, sections 24 apart:
   1. **Radio strip**: a flat `Card`, 72 high, the whole card one button "Open radio view": three `md` `Reading`s (RSRP, RSRQ, SINR) and a chevron. On iOS it is left out.
   2. **Banner slot**: one `Banner` at a time.
   3. **Current test** (`Card`, padding 16, gap 12): the line "{Test} test running" as the wireframe; the live value as an `lg` `Reading`; a `Progress` bar (6 high) with "{elapsed} of {duration} s" at its end; a Mist line "Test {i} of {n} · point {k} of {m}". Between tests it holds the next step's line instead.
   4. **Script**: one `ListRow` per test, 56 high: the test's name, its value or state at the end, and the Mist "Saved on the phone" once done.
   5. **Points** (points mode): one `ListRow` per point: "Point {k}", a Mist line with its state ("Done", "Next · {n} m away", "Waiting", "Stopped"), the selected one marked with a check. **Route** (route mode) instead: a `Card` with `ListRow`s "Distance", "Time", "Cycles", "Last cycle".
   6. **Facts**: `ListRow`s "Speed-test server" and "Battery", and the Mist line "Times in {zone}".
3. **Action bar** (`ActionBar`), by state: ready, primary "Start tests" (route: "Start the route") and secondary "Stop session"; running, secondary "Stop tests" (route: "Stop the route") only, outlined as the wireframe draws it; all points done, primary "Stop session"; a saved session, primary "Start session".

## 5. Components

- **Phone kit** [06c §3]: `PageHeader`, `Card`, `ListRow`, `Pill`, `Banner`, `Sheet`, `Button`, `Progress` (the web's, phone form), `Reading` and `ActionBar` (K4's proposals), `EmptyState`, `ErrorState`, `Skeleton`, `Toast`.
- No new kit component. A route map is not drawn in V1 (K5-Q7).
- **Code home**, feature `session` [06c §3]: `components/run-tests-view.tsx`, `radio-strip.tsx`, `current-test-card.tsx`, `script-list.tsx`, `point-list.tsx`, `route-card.tsx`, and K4's `session-facts.tsx` and `session-state-pill.tsx`. Services: `services/speed-test-service.device.ts` (the LibreSpeed client and the page load) and `.mock.ts`, which replays `testsFixtures` on a timer. Repositories: results and points in `lib/db` [P39]. Stores: `store/test-run-store.ts` (the running test and its progress, at most two changes a second), K4's `session-store.ts` and `live-radio-store.ts`. Hooks: `use-test-run.ts`, `use-point-distance.ts`.
- **Data path** [06c §6]: speed-test service → results repository (each result written as it ends) and test-run store → hooks → components. The distance to a point is display geometry worked out on the phone; whether a point counts is the API's call.

## 6. Data

Fixtures: `features/session/mocks/tests.fixtures.ts` · `testsFixtures`, with `visitsFixtures.today`, `radioFixtures.nrSa` and `deviceSessionFixtures.enrolled`; the clock is `apps/field/lib/mock/clock.fixtures.ts` · `clockFixtures.referenceMorning` (18 Nov 2026 · 08:40 Asia/Riyadh). Values are **proposed**, in the right ranges and units.

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Plan | `{ id, name, mode, tests[] }`; mode `points` or `route`; test `{ kind, pings, duration_s, timeout_s }` | s | the title; the script list | with the visit, `GET /v1/workspaces/{workspaceId}/visits` [DID · Endpoints; DID · Offline and sync: "test plans download"]; the fields **inferred** | `visitsFixtures.today`: "Standard test", points mode, the durations of section 3 |
| Points | array `{ id, name, lat, lon, radius_m }` | m | "Point 1" | with the visit (**inferred**) | Site 0412: three points; Site 0388: two points; Site 0174: the baseline's four points (D10's `verificationWithField`) |
| Distance to the point | number | m | "140 m away"; under 1 km in m, else "1.2 km" | worked out on the phone from the location | `testsFixtures.running`: 12 m from point 1 |
| Location accuracy | number | m | "±6 m" | `expo-location` [DID] | ±6 m |
| Running test | `{ kind, elapsed_s, duration_s, live_value }` | s; Mbps or ms | "Download test running"; "212" "Mbps"; "8 of 15 s" | speed-test service | `testsFixtures.running`: latency done, download at 8 of 15 s, 212 Mbps |
| Result | `{ id, session_id, point_id, cycle, kind, started_at, ended_at, value, unit, jitter_ms, state, stop_reason, server_id, radio, replaced_by }`; kind `download`, `upload`, `latency`, `web` (D10's and K3's names); state `done`, `stopped`; stop_reason `signal_lost`, `no_connection`, `server_unreachable`, `stopped_by_you`, `timed_out` | Mbps, ms, s | "236 Mbps"; "18 ms · jitter 4 ms"; "1.4 s"; a stopped test shows no figure, only its reason | results repository; uploaded with `POST /v1/workspaces/{workspaceId}/sessions/{sessionId}/results` [DID · Endpoints], idempotent by result ID (a UUIDv7 [DID · Offline and sync]); the shape **proposed** | `.running`; `.done`; `.failedMidway` |
| Radio at the moment | K4's serving fields, summarised over the test | dBm, dB | the strip live; K6 after | samples repository (K6-Q3) | `radioFixtures.nrSa` |
| Speed-test server | `{ name, url, token, expires_at }` or null | — | "Speed-test server" · its name; the token is never shown or logged; null is the "No speed-test server" state | `GET /v1/devices/me` → `speed_test_server` [06c §5.4; K9 §6] (**inferred**); the token [ARCH · Integrations; FA-14] | `deviceSessionFixtures.enrolled` ("North region speed test", as K9); the no-server scenario as K9's `noSpeedTestServer` |
| Route | `{ distance_m, duration_s, cycles, last_cycle_at }` | m, min | "2.4 km", "18 min", "6", "08:39" | worked out from the location samples | no fixture yet (section 13) |
| Battery, session state, zone | as K4 | | | as K4 | as K4 |

`testsFixtures` (alternatives of one Site 0412 session, times before the fixture clock):
- `.running`: started 08:31; point 1 of 3, 12 m from it, ±6 m; latency 18 ms, jitter 4 ms, at 08:39; download since 08:39:52, at 8 of 15 s, 212 Mbps; upload and web page waiting.
- `.done`: three points done, the values in K6 §6; the session stopped at 08:31, not saved yet.
- `.failedMidway`: point 1 done; at point 2, latency 21 ms, then the download stopped after 6 s, signal lost at 08:39:46; upload and web page not run; the radio at that moment `.noSignal`.

**Scenarios** [06c §9]: default (ready at point 1); `.running`; `.failedMidway`; `.done` (all points done); offline (no data connection); slow (the server answers late); no speed-test server; error (the test engine fails); access changed and revoked with `apps/field/lib/mock/problem.fixtures.ts` · `problemFixtures.forbidden` and `.deviceRevoked`.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Start the session | K5 opens from K3's "Start the tests" with no session running | K4's permission steps, then a session row, the foreground service and the radio listener; recording begins (**proposed**) | `field_sessions.record` | none: "Start the tests" was the request | Pill "Recording"; live region "Recording started" | K4's refused and error states |
| Start tests | Primary "Start tests" | Records the point's place and accuracy, then runs the script in order; each result is written to the phone as it ends | `field_sessions.record` | none | The title becomes "Running: {plan}"; live region "{Test} test started" | The states of section 8 (signal lost, no connection, server not answering, pass expired) |
| Stop tests | Secondary "Stop tests" | The running test ends as "Stopped by you" with no figure; the rest at this point don't run; recording goes on | as above | none: results so far stay | `Toast` "Tests stopped at point {k}. Results so far are saved on the phone." | — |
| Choose a point | A point's row | Selects it; the distance shows | as above | none | The row shows its check; live region "Point {k} selected, {n} metres away" | — |
| Run the rest | Primary "Run the rest", after a stop or a lost signal | Runs the remaining tests at the same point, from the stopped one | as above | none | As Start tests | As Start tests |
| Start the route, Stop the route | The route buttons | Cycles run until stopped; stopping ends the running cycle as "Stopped by you" | as above | none | `Toast` "Route stopped after {n} cycles." | As Start tests |
| Stop session | "Stop session" | Recording stops; the session becomes "Not saved yet"; K6 opens | as above | With points left, a `Sheet`: "Stop the session?" · "{n} points haven't been tested. You can still run them from the results before you save." · "Stop session", "Keep testing" | K6 opens; live region "Session stopped" | Alert `Toast` "Couldn't stop the session. Try again." |
| Open radio view | The radio strip | Opens K4 | anyone on the screen | none | K4 opens | — |

- **Starting while paused** resumes recording first, and says so: "Recording resumed" (**proposed**, K5-Q6). A saved session is closed, so "Start session" starts a new one with K4's steps.
- **Losing signal mid-test** (**proposed**, K5-Q2): with no serving cell, or no data for 5 s during a test, the test ends as "Stopped · signal lost" with no figure, since a part-run figure doesn't compare; the rest at that point don't run; recording goes on and records the gap. When the signal is back, "Run the rest" shows. On a route, the cycle is marked incomplete and the next one starts once the connection returns.
- **The distance** never blocks a test. Beyond the point's radius (50 m proposed, from the visit) a warning shows, and the result keeps its distance; the API decides whether it compares (K5-Q4).
- Without `field_sessions.record`, every button is disabled with the reason "Field engineers run tests." [06 §8].

## 8. States

| State | When | Exact copy |
| --- | --- | --- |
| Ready | default, before the first test | Title "Standard test"; subtitle "Serving: NR_0412_2 · SA"; Pill "Recording". Card: "Point 1 of 3" · "Ready. You're 12 m from the point." Script rows "Latency", "Download", "Upload", "Web page load", each "Waiting". Facts "Speed-test server" · "North region speed test"; "Battery" · "82% · 6% used since 08:31"; "Times in Asia/Riyadh". Buttons "Start tests", "Stop session" |
| Running | `.running` | Title "Running: standard test". Card: "Download test running" · "212" "Mbps" · "8 of 15 s" · "Test 2 of 4 · point 1 of 3". Rows "Latency" · "18 ms · jitter 4 ms" · "Saved on the phone"; "Download" · "Running"; "Upload" and "Web page load" · "Waiting". Button "Stop tests" |
| Point done | a point's script ends | Card: "Point 1 done. Go to point 2, 140 m away." Buttons "Start tests", "Stop session" |
| All points done | `.done` | Card: "All 3 points tested. Stop the session to see the results." Button "Stop session" |
| Route | route mode | Ready: "Start the route when you're ready to move." Running: "Cycle {n} · {Test} test running". Rows "Distance", "Time", "Cycles", "Last cycle". Buttons "Start the route", "Stop the route" |
| Far from the point | beyond the point's radius | Warning `Banner`: "**You're {n} m from point {k}.** Move closer so the results compare with other runs." |
| Rough location | accuracy worse than the point's radius | Info `Banner`: "**Location accurate to ±{n} m.** The point's place may be off." |
| Signal lost | `.failedMidway` | Pill "No signal". Warning `Banner`: "**Signal lost at 08:39:46.** The download test stopped, and the rest at point 2 didn't run. Radio readings are still recorded." Rows "Download" · "Stopped · signal lost"; "Upload", "Web page load" · "Not run". When it returns: "Signal is back." and the button "Run the rest" |
| No data connection | offline | Info `Banner`: "**No data connection.** Speed tests need a data connection. Each test you start records 'No connection' with the radio readings, which shows the gap. Radio recording goes on." (K5-Q3) |
| Server not answering | connected, the server times out | Warning `Banner`: "**The speed-test server isn't answering.** Tests record 'Server unreachable'. Try again in a few minutes." |
| Pass expired | the server's token has expired (FA-14) | Warning `Banner`: "**The speed-test pass has expired.** Connect to CellScribe once to renew it, then start again." "Start tests" disabled with that reason |
| No speed-test server | none set for the workspace (K9 §8) | Warning `Banner`: "**No speed-test server is set for North region.** Tests can't run until an admin sets one. Radio readings are still recorded." "Start tests" disabled with the reason "No speed-test server. Ask your admin." |
| Paused | recording paused on K4 | Info `Banner`: "**Recording is paused.** Starting the tests resumes it." |
| Starting | the session is starting | The line "Starting the session." with `Skeleton`s for the strip; K4's permission `Sheet`s when needed |
| Saved | the visit's last session is saved or synced | Pill "Saved on the phone" or "Synced". Line "This session is saved. Start a new one to test again." Button "Start session" |
| No plan | the visit has no plan | `EmptyState`: "No test plan for this visit" · "The engineer who planned the visit can add one on CellScribe." |
| No points | a points plan with none | Line "This plan has no test points. Each run marks a point where you are." |
| Loading | the plan and points are read from the phone | `Skeleton`s for the card and four rows |
| Location refused or off | K4's permission states | K4's copy, with K4's buttons |
| Error | the test engine fails | `ErrorState`: "Couldn't run the test" · "Something went wrong on this phone. Results so far are saved." · "Try again" |
| No permission, access changed, revoked | as K4 | K4's copy, with "Field engineers run tests." |
| iOS (V2) | no radio | The strip is left out; Mist line "Radio readings need an Android phone. Results are saved without them." |

Not applicable: Partial data, Not enough data, Stale, Waiting for approval and Validation.

## 9. Overlays and emails

- No web overlay. The "Stop the session?" `Sheet` (section 7).
- The recording notification (K4 §9) adds the running test: "{Test} test running · point {k} of {m}". It changes only when a test starts or ends.
- No email.

## 10. Responsive behaviour

| Size | Behaviour |
| --- | --- |
| Compact, 360 × 640 | The strip keeps three `md` readings; the current test card stays above the fold; the facts scroll |
| Standard, 412 × 915 | As section 4 |
| Large, 600 and wider | One column, at most 560 wide, centred [06c §9] |
| Landscape | The header shrinks to 48; the current test card stays first; the body scrolls between the header and the action bar |
| Font scale to 200 % | The strip shows the serving cell and RSRP only, with "Open radio view"; script rows wrap to two lines; the action bar's buttons stack, primary on top |

## 11. Motion

- The progress bar moves once a second, with no easing; with reduce motion it still steps, since it carries the information. The live value changes without transition [06c §11].
- Rows change state without motion; the `Sheet` and `Toast` use K4's presets, and fade with reduce motion. Nothing pulses.

## 12. Accessibility

- The title is the heading; "Script", "Points" or "Route" are headings. Focus order: back, the pill, the strip, the banner, the current test, the script, the points, the facts, the action bar.
- **What is announced.** One polite live region speaks a test's start and end only: "Download test started", "Download 236 megabits per second". Losing and getting back the signal, a stop and a finished point join it. At most one sentence every 10 s, except the end of a test, which is never dropped. Live values and the elapsed seconds are not announced.
- **On focus.** The progress bar is a `progressbar` with its value ("Download, 8 of 15 seconds") read when focused. The strip reads "Open radio view. Serving NR_0412_2, RSRP minus 88 decibel milliwatts." Units are spoken in full.
- 48 dp targets, 8 apart. The selected point is announced as selected. Status rows and pills carry an icon and a word.
- Sunlight and contrast as K4 §12: Daylight by default, values in the text colour, no meaning by colour alone.

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (jest-expo and Testing Library unless marked Maestro) |
| --- | --- | --- |
| 1 | "Start tests" runs latency, download, upload and web page load in order, writing each result to the phone as it ends | "K5 runs the script in order and saves each result" |
| 2 | While a test runs, the card shows its name, live value with unit, and progress | "K5 shows live progress" |
| 3 | "Stop tests" ends the running test as "Stopped by you" with no figure | "K5 stops a running test" |
| 4 | Losing the signal mid-test stops it with its reason and offers "Run the rest" once the signal is back | "K5 handles a lost signal mid-test" |
| 5 | With no data connection, each test records "No connection" with its radio readings | "K5 records tests with no connection" |
| 6 | Beyond the point's radius a warning shows and the test can still start | "K5 warns when far from the point" |
| 7 | "Stop session" with points left asks first, then opens K6 | "K5 stops the session" |
| 8 | Route mode cycles until "Stop the route" and counts the cycles | "K5 runs a route" |
| 9 | The radio strip opens K4; on iOS it is left out | "K5 links the radio strip to K4" |
| 10 | The live region speaks test starts and ends only | "K5 announces tests without reading every value" |
| 11 | Ready, running, signal lost and all points done flow end to end on an emulator | Maestro: "K5 runs the standard test at three points" |
| 12 | Compact (360 × 640), standard (412 × 915), large and landscape, and font scale 200 %, behave as section 10 | Maestro: "K5 at the phone sizes" |

**Before the V1 build:**

- **K5-Q1 (user) · What the web test measures.** The sources name it ("web tests", "web load") but never define it [INV · K5; PLAN · What it does]. Options: (a) the load time of one fixed page on the workspace's speed-test server; (b) the load time of public sites the workspace lists; (c) both. Recommendation: (a): it repeats exactly before and after a change and works on self-hosted and air-gapped installs. (b) depends on sites CellScribe doesn't control.
- **K5-Q2 (user) · Losing signal mid-test.** Section 7's rule: stop after 5 s without data, keep no figure, offer "Run the rest". Recommendation: accept.
- **K5-Q3 · Tests with no connection.** Settled in the group review (main thread, 20 Nov 2026): radio recording works without signal; speed tests need a data connection, and with none they record "No connection" with their radio readings [06c §7]. (The alternative, disabling "Start tests" until there is a connection, is not taken.)
- **K5-Q4 (user) · The same point.** A radius per point, 50 m by default, set with the visit; beyond it a warning, never a block, and the API decides whether the result compares. Recommendation: accept.
- **K5-Q5 (user) · Two stops.** The wireframe shows one "Stop session" while a test runs. K5 shows "Stop tests" while a test runs and "Stop session" between tests, so stopping a test never ends the session by accident. Recommendation: accept.
- **K5-Q6 (user) · Starting while paused** resumes recording. Recommendation: accept.
- **K5-Q7 (user) · A route map in V1.** The DID's session screen shows "the route" [DID · Screen map]. A map needs `MapPanel`'s phone form, which K3 proposes with a `visit` variant, and tiles on the phone (K3-Q7). Options: (a) no map on K5 in V1; distance, time and cycles here, the route on K3 and K14; (b) a `session` variant drawing the track live. Recommendation: (a).
- **K5-Q10 · What the standard test runs.** Settled in the group review (main thread, 20 Nov 2026): the standard test runs four tests, download, upload, latency and the web page load, as the Product plan [PLAN · What it does], D10 and K14 have them. K3's fixture is amended to match.
- **K5-Q11 (user) · Starting on arrival.** K3's "Start the tests" opens K5, which starts the session at once, asking for location then [DID · Permissions]. Recommendation: accept; K4's "Start session" covers a look at the radio first.

**Settled by ADR 0010 (20 Nov 2026):**
- **K5-Q8 · ADR 0010 (FA-14):** the speed-test pass is in `/v1/devices/me`: HMAC-signed, scoped to the device and the workspace, valid 24 hours and renewed on every read; the proxy in front of LibreSpeed checks it. The tests run in a Kotlin module (`modules/speedtest`).
- **K5-Q9 · ADR 0010:** a fixed, versioned test page beside LibreSpeed, behind the same token check.

**Settled in the group review (main thread, 20 Nov 2026):**
- The standard test runs four tests, and Site 0174's plan has the baseline's four points.
- Speed tests with no data connection record "No connection" while radio recording carries on (K5-Q3).
- K5's split into "Stop tests" and "Stop session" (K5-Q5) stays.
- Problem fixtures come from `apps/field/lib/mock/problem.fixtures.ts`.

**For a later step:**

- `field.test_plan`'s fields, the result's shape and the upload order, with FA-12, at the contract step (2.5).
- LibreSpeed's default order and durations, checked against its documentation in Phase 7.
- A route fixture, `testsFixtures.route` (proposed), with distance, time and six cycles.
