# K6 · Test result

Step 1C, group K · 20 Nov 2026. A phone spec in the form of [06c §9](../06c-field-app.md). Sources in brackets use the tags of 06 and 06c; FA-n are 06c §11's open points. **Inferred**, **proposed** and **decision** mean what they mean in 02. The session's model, the state pills, `Reading` and `ActionBar` are K4's (K4 §3, §5); the result's shape is K5's (K5 §6).

## 1. Identity

| | |
| --- | --- |
| ID and name | K6 · Test result [INV · K6] |
| Route | `/(app)/visits/[visitId]/sessions/[sessionId]`, in the `(app)` stack, with no tab bar; guard: device token [06c §4]. Query (**proposed**): `?point={pointId}` scrolls to that point and opens it |
| Release | V1, flag `field` [06c §4]. Photos are V2 (K11, flag `field_kit`), so K6 shows no photo strip in V1 [INV · K11; 02 · N9] |
| Label | confirmed [INV · K6; DID · Screen map, Results; DID · Wireframe]. What "Save" and "Run again" do, how the radio readings are summarised for a test, and all copy are **proposed** |
| Can see it | A field engineer with an enrolled phone, for sessions on visits assigned to them: `visits.read`, assigned only [07b · 4]. The phone holds only its own sessions |
| Can act on it | Save results, run again: `field_sessions.record`, field engineer [07b · 4], and `record` in the visit's `allowed_actions` [F3; K3 §1], kept from `GET /v1/devices/me` and the visit for offline use [06c §5.4] |

## 2. Reference

No board exists for the phone [06c §9]. K6 follows the DID wireframe's right-hand screen in `docs/sources/markdown/media/database-and-interface-design/image4.png`: the title "Results", the line "Saved on the phone", Download, Upload and Latency, a "Photos" row of three tiles, the pill "Syncs when back online", and "Finish visit" at the foot. K6 keeps the title, the "Saved on the phone" line, the results (with the web page load) as readings in place of bars, and the pill. It leaves out the photos (V2) and "Finish visit", which the inventory does not give K6 (K6-Q2).

## 3. Purpose, entry points and exits

Show one session's results per point or along the route, each with the radio readings taken at the same moment, so the engineer can save them or run a point again [INV · K6].

- **Saving (proposed, K6-Q1).** Results are written to the phone as each test ends, so closing the app loses nothing [DID · Offline and sync]. "Save results" closes the session: nothing more is added, it joins the sync queue (K8), and it uploads when a connection allows [06c §6: "when a session ends"]. Leaving K6 any other way, or the app closing, saves it the same way, so nothing ever waits on a button; "Not saved yet" lasts only while K6 is open after "Stop session". K3 then lists it as saved (K3 §6) and K8 as waiting (K8 §6).
- **Running again (proposed, K6-Q4).** Before saving, it reruns a point, or the whole plan, in the same session through K5. The earlier result stays, marked "Replaced by a rerun", since measurements are append-only [DID · Offline and sync]; the newest counts. After saving, it starts a new session with the same plan and points.
- **Radio at the same moment (proposed, K6-Q3).** For each test: the serving cell that served longest, its mode, and the median RSRP, RSRQ and SINR of the samples taken during the test. A handover during the test is named.
- **Entry points.** K5's "Stop session"; a session on K3 (K3 spec); an item on K8 (K8 spec); "Your run" on K7.
- **Exits.** After saving, "Back to the visit" (K3), or "Back to the validation" (K7) when K7 started the session; "Run again" (K5); "Open the sync queue" (K8) after a failed upload. Back with the session unsaved saves it first (section 7).

## 4. Layout

Theme values in dp [06c §8, §9]. One column, inside the safe areas.

1. **Header** (`PageHeader`, phone form), 56 high: back; the title "Results"; the subtitle, the session's state: "Not saved yet", "Saved on the phone" or "Synced at {time}".
2. **Scrolling body**, padding 16, sections 24 apart:
   1. **Banner slot**: one `Banner` at a time.
   2. **Summary** (`Card`): `ListRow`s "Visit", "Plan", "Recorded", "Phone", "Speed-test server", "Battery"; the Mist line "Times in {zone}".
   3. **One card per point** (`Card`, padding 16, gap 12): the heading "Point {k}"; a Mist line "{time} · ±{accuracy} m · {distance} m from the planned point"; the results as `md` `Reading`s in a two-by-two grid: "Download", "Upload", "Latency" (with the Mist "jitter {n} ms"), "Web page load"; then "Radio at the same moment", one `ListRow` per test or one shared row when every test had the same serving cell: "{cell} · {mode}" and "RSRP {v} dBm · RSRQ {v} dB · SINR {v} dB". A stopped test adds a tertiary "Run again at this point". Earlier results sit behind a disclosure.
   4. **Route** (route mode) instead of the points: a `Card` with "Distance", "Time", "Cycles"; per test "Median", "Lowest", "Highest"; then one `ListRow` per cycle, ten at most, with "Show all {count} cycles".
   5. **Marked points**: one `ListRow` per point marked on K4, with its time, serving cell and RSRP.
   6. **Sync pill**, after the content as the wireframe draws it: "Syncs when back online", "Syncing", "Synced" or "Couldn't upload" (K8's words); shown only once saved.
3. **Action bar** (`ActionBar`): not saved, primary "Save results" and secondary "Run again"; saved, primary "Back to the visit" (or "Back to the validation") and secondary "Run again".

## 5. Components

- **Phone kit** [06c §3]: `PageHeader`, `Card`, `ListRow`, `Pill`, `Banner`, `Button`, `Reading` (`md`) and `ActionBar` (K4's proposals), `EmptyState`, `ErrorState`, `Skeleton`, `Toast`.
- No new kit component.
- **Code home**, feature `session` [06c §3]: `components/test-result-view.tsx`, `session-summary.tsx`, `point-result-card.tsx`, `result-grid.tsx`, `radio-at-moment.tsx`, `replaced-results.tsx`, `route-summary.tsx`, `marked-points.tsx`, `sync-pill.tsx`. Repositories: sessions, points and results in `lib/db` [P39], since K3, K7 and K8 read them; the outbox and the sync store in `lib/sync` (K8 §5). Store: `store/session-result-store.ts`, keyed by session. Hooks: `use-session-result.ts`, `use-save-session.ts`.
- **Data path** [06c §6]: the repositories → the store → hooks → components. The sync engine in `lib/sync` reports each item's state to the outbox; K6 reads it through the sync store, never from the engine.

## 6. Data

Everything shown is read from the phone. The phone wins on measurements, so nothing here is overwritten by a download [DID · Offline and sync]. Fixtures: `testsFixtures.done` and `.failedMidway` (`features/session/mocks/tests.fixtures.ts`), with `visitsFixtures.today`, `radioFixtures` and `deviceSessionFixtures.enrolled`. Values are **proposed**, in the right ranges and units.

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Session | `{ id, visit_id, plan_id, started_at, stopped_at, saved_at, synced_at, state }`; state `stopped`, `saved`, `synced` | — | the subtitle; "Recorded" · "07:58 to 08:31" | sessions repository; uploaded with `POST /v1/workspaces/{workspaceId}/sessions` [DID · Endpoints] once saved; the shape **inferred** | `.done`: 07:58 to 08:31, not saved |
| Visit, plan | names | — | "Site 0412"; "Standard test · 3 points" | the visit, downloaded with `GET /v1/workspaces/{workspaceId}/visits` [DID] | `visitsFixtures.today` |
| Phone, server, battery | `{ model, os_version }`; name; `{ start_pct, end_pct }` | % | "Pixel 8 · Android 14"; "North region speed test"; "6% used" | stamped on the session [PLAN · Build: "Each log carries the phone model and OS version"]; the server from `GET /v1/devices/me` | `deviceSessionFixtures.enrolled`; battery 94 to 88 |
| Points | array `{ id, name, kind, taken_at, lat, lon, accuracy_m, distance_m }`; kind `planned` or `marked` | m | "Point 1"; "08:04 · ±6 m · 4 m from the planned point" | points repository | `.done`: points 1 to 3; one marked point |
| Results | K5's result | Mbps, ms, s | "236" "Mbps"; "18" "ms" with "jitter 4 ms"; "1.4" "s"; one decimal under 100 Mbps, none above; stopped: "—" with its reason | results repository; uploaded with `POST …/sessions/{sessionId}/results` [DID] | `.done`, below |
| Radio at the moment | `{ cell, mode, rsrp_median, rsrq_median, sinr_median, samples, handover_to }` | dBm, dB | "NR_0412_2 · SA"; "RSRP −88 dBm · RSRQ −11 dB · SINR 14 dB"; "Handover during the test: NR_0412_2 to NR_0412_3" | worked out on the phone from the samples taken during the test (**proposed**, K6-Q3); the samples upload with `POST …/sessions/{sessionId}/samples` [DID] | `.done`, below |
| Replaced | `replaced_by` on a result | — | "1 earlier result, replaced by a rerun" | results repository | `.failedMidway` after "Run again" |
| Route | K5's route fields; per test `{ median, lowest, highest }`; cycles | m, min | "2.4 km · 18 min · 6 cycles"; "Median 214 Mbps · lowest 96 · highest 251" | worked out on the phone | no fixture yet (K5 §13) |
| Sync | outbox state `waiting`, `waiting_for_wifi`, `uploading`, `failed`, `synced`; `reason` (K8 §6) | — | the sync pill; the failed banner | the outbox in `lib/sync` [06c §6; K8 §5] | scenarios below |
| Zone | IANA zone | — | "Times in Asia/Riyadh" | `GET /v1/devices/me` [06c §5.4] | `deviceSessionFixtures.enrolled` |

`testsFixtures.done` (Site 0412, recorded 07:58 to 08:31 Asia/Riyadh):

| Point | Taken | Download | Upload | Latency | Web page load | Radio at the moment |
| --- | --- | --- | --- | --- | --- | --- |
| Point 1 | 08:04 · ±6 m · 4 m | 236 Mbps | 41.5 Mbps | 18 ms · jitter 4 ms | 1.4 s | NR_0412_2 · SA · −88 dBm · −11 dB · 14 dB |
| Point 2 | 08:15 · ±5 m · 7 m | 198 Mbps | 36.2 Mbps | 21 ms · jitter 5 ms | 1.6 s | NR_0412_2 · SA · −93 dBm · −12 dB · 11 dB |
| Point 3 | 08:26 · ±8 m · 3 m | 151 Mbps | 28.9 Mbps | 24 ms · jitter 6 ms | 1.9 s | NR_0412_3 · SA · −97 dBm · −13 dB · 8 dB |

Marked point 1, 08:21, NR_0412_2, RSRP −95 dBm. `testsFixtures.failedMidway`: point 2 holds latency 21 ms, jitter 5 ms; the download stopped at 08:39:46, signal lost; upload and web page not run.

**Scenarios** [06c §9]: default `.done` (not saved); `.failedMidway`; saved and offline; waiting for Wi-Fi; syncing; synced (at 08:36); couldn't upload (`apps/field/lib/mock/problem.fixtures.ts` · `problemFixtures.batchRefused`, 422, K8's); not found; error (the local read fails); access changed and revoked (`problemFixtures.forbidden`, `.deviceRevoked`).

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Save results | Primary "Save results" | The session closes and joins the outbox; it uploads now if connected, else later | `field_sessions.record` | none | Subtitle "Saved on the phone"; the sync pill; live region "Results saved on the phone" | Alert `Toast` "Couldn't save the results. They're still on this phone. Try again." |
| Run again | Secondary "Run again" | Not saved: K5 for the same session at point 1. Saved: a new session with the same plan and points, in K5 | as above | none | K5 opens | As K5's start |
| Run again at this point | Tertiary on a point with a stopped test | K5 at that point (`?point=`), in the same session | as above | none | K5 opens with the point selected | — |
| Show earlier results | The disclosure on a point | Shows the replaced results in Mist, each "Replaced" | anyone on the screen | none | — | — |
| Back to the visit, back to the validation | Primary, once saved | K3, or K7 when K7 started the session | anyone | none | — | — |
| Leave | Back, or any other way out but "Run again", while not saved | Saves the session as "Save results" does, then leaves; the app closing does the same at its next start | as above | none: nothing is lost | `Toast` "Results saved on the phone" | As "Save results"; the session stays on the phone |
| Open the sync queue | Tertiary in the failed banner | K8 | anyone | none | K8 opens | — |

Without `field_sessions.record`, "Save results" and "Run again" are disabled with the reason "Field engineers save results." [06 §8].

## 8. States

| State | When | Exact copy |
| --- | --- | --- |
| Not saved yet | `.done` | Title "Results"; subtitle "Not saved yet". Summary rows "Visit" · "Site 0412"; "Plan" · "Standard test · 3 points"; "Recorded" · "07:58 to 08:31"; "Phone" · "Pixel 8 · Android 14"; "Speed-test server" · "North region speed test"; "Battery" · "6% used"; line "Times in Asia/Riyadh". Point cards "Point 1" · "08:04 · ±6 m · 4 m from the planned point", readings "Download", "Upload", "Latency", "Web page load", then "Radio at the same moment". "Marked points". Buttons "Save results", "Run again" |
| Saved, offline | saved, no connection | Subtitle "Saved on the phone"; Pill (neutral, `cloud-off`) "Syncs when back online" [DID · Wireframe]. Buttons "Back to the visit", "Run again" |
| Syncing | saved, uploading | Pill (neutral) "Syncing" |
| Synced | every part acknowledged | Subtitle "Synced at 08:36"; Pill (success, `cloud-check`) "Synced" |
| Waiting for Wi-Fi | saved, "Upload on Wi-Fi only" on, on mobile data (K8 §8) | Pill (neutral, `wifi`) "Waiting for Wi-Fi" |
| Couldn't upload | the upload was refused | Pill (critical, `circle-x`) "Couldn't upload" (K8 §6). Warning `Banner`: "**Couldn't upload these results.** They're kept on this phone. {reason}" with "Open the sync queue" |
| A test stopped | `.failedMidway` | Warning `Banner`: "**Point 2 is incomplete.** Run it again before you save, or save it as it is." In the card: "Download" · "—" · "Stopped · signal lost at 08:39:46"; "Upload", "Web page load" · "—" · "Not run"; button "Run again at this point" |
| Replaced | a point was run again | Disclosure "{count, plural, one {# earlier result} other {# earlier results}}, replaced by a rerun"; the rows in Mist, each with "Replaced" |
| Handover | the serving cell changed during a test | Mist line "Handover during the test: NR_0412_2 to NR_0412_3" |
| No radio for a test | no signal through the test | "Radio at the same moment" · "—" · "No signal during this test" |
| Route | route mode | "Route" · "2.4 km · 18 min · 6 cycles"; per test "Median {v} · lowest {v} · highest {v}"; "Show all {count} cycles" |
| No results | stopped before any test | `EmptyState`: "No test results in this session" · "Its radio readings and marked points are kept." |
| Loading | the local read | `Skeleton`s for the summary and one point card |
| Not found | an unknown session, or a synced one pruned after 7 days [06c §6] | `EmptyState`: "These results aren't on this phone" · "Synced sessions are removed from the phone after 7 days. They're on CellScribe." · "Back to the visit" |
| Error | the local read fails | `ErrorState`: "Couldn't open these results" · "They're still on this phone." · "Try again" |
| Offline | no connection | No change before saving; after, the "Saved, offline" state. Saving needs no connection [INV · K: "every action works offline and syncs later"] |
| No permission | no `field_sessions.record` | Info `Banner`: "**View only.** Field engineers save results." |
| Access changed | a 403 on a device call | Warning `Banner`: "**Your access to North region changed.** Results stay on this phone and don't upload." |
| Revoked | 401 `device-revoked` | The app wipes and opens K1 [06c §5.2, step 8] |
| iOS (V2) | no radio | "Radio at the same moment" · "—" · "Radio readings need an Android phone" |

Not applicable: Partial data, Not enough data, Stale, Waiting for approval and Validation: K6 judges nothing; K7 shows the verdict.

## 9. Overlays and emails

- No web overlay and no `Sheet`: leaving saves, so nothing needs confirming.
- No email, and no photo screen in V1 (K11 is V2).

## 10. Responsive behaviour

| Size | Behaviour |
| --- | --- |
| Compact, 360 × 640 | The two-by-two result grid stays; the radio line wraps after the mode |
| Standard, 412 × 915 | As section 4 |
| Large, 600 and wider | One column, at most 560 wide, centred [06c §9] |
| Landscape | The header shrinks to 48; one column, at most 560 wide, centred |
| Font scale to 200 % | The grid becomes one result per row, the unit beside the value; the radio values go one per line; the action bar's buttons stack, primary on top |

## 11. Motion

- Nothing moves on arrival. The subtitle and the sync pill change without motion when saving or syncing [06c §11].
- The disclosure opens without motion. The `Toast` slides in; with reduce motion it fades. Skeletons hold still under reduce motion.

## 12. Accessibility

- The title is the heading; each point card is a region named by its heading ("Point 1"); "Marked points" and "Route" are headings. Focus order: back, the banner, the summary, the points in order, the marked points, the sync pill, the action bar.
- Each result reads in full: "Download, 236 megabits per second"; "Latency, 18 milliseconds, jitter 4 milliseconds"; a stopped one, "Download, no result, stopped, signal lost at 08:39:46". The radio line reads "Radio at the same moment: NR_0412_2, 5G standalone, RSRP minus 88 decibel milliwatts, RSRQ minus 11 decibels, SINR 14 decibels".
- One polite live region speaks "Results saved on the phone", "Syncing" and "Synced"; a failed upload uses an alert. Nothing else is announced.
- 48 dp targets, 8 apart; the disclosure exposes its expanded state. Sunlight and contrast as K4 §12; the sync pill and every state carry an icon and a word.

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (jest-expo and Testing Library unless marked Maestro) |
| --- | --- | --- |
| 1 | Each point shows download, upload, latency with jitter, and web page load, with units and tabular figures | "K6 shows each point's results with units" |
| 2 | Each test shows the radio readings taken during it: the serving cell, the mode and the median RSRP, RSRQ and SINR | "K6 shows the radio readings at the same moment" |
| 3 | A stopped test shows a dash with its reason, never zero, and offers "Run again at this point" | "K6 explains a test that stopped" |
| 4 | "Save results" works offline, shows "Saved on the phone" and "Syncs when back online", and adds the session to the outbox | "K6 saves results offline" |
| 5 | Once synced, the subtitle reads "Synced at {time}" | "K6 shows a synced session" |
| 6 | Running a point again keeps the earlier result as "Replaced" | "K6 keeps a replaced result" |
| 7 | Leaving unsaved, or restarting the app, saves the session; "Run again" keeps it open | "K6 saves the session on leaving" |
| 8 | No photo strip appears with `field_kit` off | "K6 shows no photos in V1" |
| 9 | Stop, review and save run end to end on an emulator in airplane mode | Maestro: "K6 saves a session with no signal" |
| 10 | Compact (360 × 640), standard (412 × 915), large and landscape, and font scale 200 %, behave as section 10 | Maestro: "K6 at the phone sizes" |
| 11 | No serious or critical accessibility issue with TalkBack labels and roles in both themes | jest-expo with Testing Library's accessibility queries and a Maestro TalkBack pass: "K6 passes accessibility checks in both themes" |

**Before the V1 build:**

- **K6-Q1 (user) · What "Save" does.** The inventory names "Save"; the wireframe already says "Saved on the phone". Options: (a) "Save results" closes the session and queues it, and leaving K6 or the app closing saves it the same way; until then "Run again" adds to the same session. (b) Only "Save results" saves; an unsaved session waits on the phone, which K3 and K8 would have to list. (c) The session saves as soon as it stops, and K6 has no "Save", against the inventory. Recommendation: (a): nothing waits on a button, K3 and K8 stay as written, and "Run again" keeps a clean meaning.
- **K6-Q2 (user) · "Finish visit".** The wireframe puts it on the results screen, and the DID lists "finish the visit" there; the inventory gives K6 "Save, run again" only. Options: (a) K3 holds "Finish visit". (b) K6 shows it after saving. Recommendation: (a), as K3-Q1 proposes; K6's "Back to the visit" leads there.
- **K6-Q3 (user) · Radio at the same moment.** The serving cell that served longest and the median RSRP, RSRQ and SINR over the test, with any handover named. Recommendation: accept.
- **K6-Q4 (user) · A rerun's earlier result** is kept and marked "Replaced"; the newest counts, and the API decides what joins a verdict (K7-Q8). Recommendation: accept.
- **K6-Q5 (user) · The route summary.** Median, lowest and highest per test, with the cycles listed. Recommendation: accept.

**Settled by ADR 0010 (20 Nov 2026):**
- **K6-Q6 · ADR 0010 (FA-12):** the order is session, samples, results, so results do not upload before the last sample batch; "Synced" means the server's counts match what the phone sent, and K8 shows "Incomplete" until then.

**Settled in the group review (main thread, 20 Nov 2026):**
- The phone is a Pixel 8 on Android 14.
- Problem fixtures come from `apps/field/lib/mock/problem.fixtures.ts`.
- The standard test's four tests are what each point shows, so the result grid already agrees.

**For a later step:**

- K11 adds photos to K6 under `field_kit` in V2, with the DID's "Retake a photo, add notes".
- The session's shape and its states in the contract (step 2.5).
