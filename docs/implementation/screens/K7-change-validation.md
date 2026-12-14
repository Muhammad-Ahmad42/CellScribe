# K7 · Change validation

Step 1C, group K · 20 Nov 2026. A phone spec in the form of [06c §9](../06c-field-app.md). Sources in brackets use the tags of 06 and 06c; FA-n are 06c §11's open points. **Inferred**, **proposed** and **decision** mean what they mean in 02. The session's model, the state pills, `Reading` and `ActionBar` are K4's; the tests are K5's; the result's layout is K6's. The verdict and its copy follow [D10](D10-change-verification.md).

## 1. Identity

| | |
| --- | --- |
| ID and name | K7 · Change validation [INV · K7] |
| Route | `/(app)/visits/[visitId]/validation`, in the `(app)` stack, with no tab bar; guard: device token, and a visit linked to a change [06c §4]. No query parameters; "View the verdict" opens a `Sheet` |
| Release | V1, flag `field` [06c §4]. The verdict exists only where `changes` is on for the workspace [06b · D10] (**inferred**) |
| Label | confirmed [INV · K7; PLAN · Field app, Change validation; PLAN · Validating a change; DID · Change validation, Before-and-after statistics]. The API computes the verdict, never the phone [06c §1]. How the phone reads the verdict, the states before it, and all copy are **proposed**; the phone-side states are **inferred** |
| Can see it | A field engineer with an enrolled phone, on a visit assigned to them and linked to a change: `visits.read`, assigned only [07b · 4] |
| Can act on it | Run the validation: `field_sessions.record`, field engineer [07b · 4], and `record` in the visit's `allowed_actions` [F3; K3 §1]. View the verdict: the verdict read, which 07b gives to Readers only (`changes.read`); how a field engineer reads it is K7-Q1 |

## 2. Reference

No board or wireframe draws K7 [06c §9]. The per-point before and after values follow K6's point cards, which come from the DID wireframe's results screen (`docs/sources/markdown/media/database-and-interface-design/image4.png`). The verdict follows D10's Verdict card and its copy [D10 §8], which follows "Detail and evidence · D4" [patterns · D4], adapted to the phone kit. The pills are D9's verdict pills [D9 §8; 05 §3.3].

## 3. Purpose, entry points and exits

Run the same tests at the same points after a change, then show the one pass or fail verdict CellScribe returns once it merges them with the before-and-after KPIs [INV · K7; PLAN · Field app].

- **The flow** [DID · Change validation; PLAN · Validating a change]: an engineer registers the change with its cells, time, rollback plan and judging window (3 days unless set); CellScribe proposes test points; when the change is planned ahead, the field engineer records a baseline there; after it, the app reminds them to repeat the same script at the same points; when the window closes, one verdict: pass, fail or not enough data.
- **The phone never judges.** It records and shows; the API computes the verdict [06c §1], and field results at the same points join it when they exist [DID · Before-and-after statistics]. Before the verdict, K7 shows the phone's own after values beside the baseline's, with no difference and no judgement (**proposed**, K7-Q4).
- **The baseline** is a session recorded at the same points before the change [PLAN; DID], through K3's "Start the tests" while the visit is in its `baseline` phase, the API marking it (K3-Q3; the session carries `visit_id` and a `phase`, K14-Q5). A planned change has `planned_at` and a `status` (`planned`, `done`, `cancelled`); `done_at` is set only when it is done (P128, deviation D9). The baseline phase reads "planned for" from `planned_at`. K7 works in the `validation` phase. When another phone took the baseline, it downloads with the visit (**inferred**, K7-Q8).
- **Entry points.** K3's "Run the validation", on a change visit in its `validation` phase (K3 §7); the reminder after the change [DID · Change validation, step 4], whose notification opens this visit (the scheme waits for P93's domain); K6's "Back to the validation".
- **Exits.** "Run the validation" (K5, on this visit, whose points are the baseline's); "Your run" (K6); back (K3).

## 4. Layout

Theme values in dp [06c §8, §9]. One column, inside the safe areas.

1. **Header** (`PageHeader`, phone form), 56 high: back; the title "Change validation"; the subtitle "{site} · {change reference}".
2. **Scrolling body**, padding 16, sections 24 apart; pull to refresh reads the verdict again:
   1. **Banner slot**: one `Banner` at a time.
   2. **Verdict** (`Card`, first in the body and in focus order): the heading "Verdict", the state `Pill`, one line that says what the verdict waits for or when it was judged, and, on a fail, a compact critical `Banner`.
   3. **The change** (`Card`): `ListRow`s "What", "Reference", "Done", "Window"; the Mist line "Times in {zone}".
   4. **One card per point** (`Card`, padding 16, gap 12): the heading "Point {k}"; a Mist line "{distance} m from the baseline point"; one `ListRow` per test: its name at the start, "Before {value}" and "After {value}" end-aligned on two lines, tabular, with units.
   5. **Runs** (`Card`): `ListRow`s "Baseline" (when, by whom, phone) and "Your run" (when, its sync state; it opens K6), and "Speed-test server".
3. **Action bar** (`ActionBar`): no run yet, primary "Run the validation"; a run saved and no verdict, secondary "Run the validation" only; a verdict returned, primary "View the verdict" and secondary "Run the validation"; in the `baseline` phase, primary "Back to the visit" (K7-Q3).

## 5. Components

- **Phone kit** [06c §3]: `PageHeader`, `Card`, `ListRow`, `Pill` (D9's verdict pills; K4's state pills), `Banner`, `Sheet`, `Button`, `Reading` (`md`, in the verdict `Sheet`), `ActionBar`, `EmptyState`, `ErrorState`, `Skeleton`, `Toast`, and the phone form of `NotEnoughData` [components · Feedback].
- No new kit component. Two pills join K4's map (**proposed**): "Not run yet", `neutral` with `circle-dashed`; "Waiting for sync", `neutral` with `cloud-off`.
- **Code home**, feature `validation` [06c §3]: `components/change-validation-view.tsx`, `verdict-card.tsx`, `change-facts.tsx`, `point-comparison-card.tsx`, `runs-card.tsx`, `verdict-sheet.tsx`, `verdict-pill.tsx`. Services: `services/validation-service.ts` with `.mock.ts` and `.http.ts`. Repositories: `repositories/validation-repository.ts` (the change, the baseline, the last verdict read); the sessions and results repositories in `lib/db` [P39], since `validation` may not import `session`, and the outbox in `lib/sync` (K8 §5). Store: `store/validation-store.ts`, keyed by visit. Hooks: `use-validation.ts`, `use-refresh-verdict.ts`. Copy in the `validation` namespace.
- **Data path** [06c §6]: the service (mock, then HTTP) → the validation repository → the store → hooks → components; the phone's own run comes from the `lib/db` repositories through the same store. K7 starts K5 by its route only.

## 6. Data

Fixtures: `features/validation/mocks/validation.fixtures.ts` · `validationFixtures`, matching D10's change and verdict fixtures, with `visitsFixtures.today` (Site 0174), `deviceSessionFixtures.enrolled` and the clocks `referenceMorning`, `afternoon` and `afterWindow` of `apps/field/lib/mock/clock.fixtures.ts`. The change copies D10's `changePassed` [D10 §6] (CR-2291, "X2 link repaired on ring R-12"), and the field block is D10's `verificationWithField`, four points. D10 gives that fixture's figures only as "proposed values" and lists none, so the figures below are **proposed**, in the right ranges and units, for D10's fixture to take.

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Change | K3's `{ id, summary, ticket_ref, done_at, after_window_end, phase, baseline }`, plus `window_days`; `phase` `baseline` or `validation`, set by the API | days | "X2 link repaired on ring R-12"; "CR-2291"; "18 Nov 2026 · 07:00"; "3 days, to 21 Nov · 07:00" | with the visit, `GET /v1/workspaces/{workspaceId}/visits` [DID · Endpoints]; a visit links to a change only [07b · 1; P8]; the block **inferred** (K3 §6) | every fixture: D10's `changePassed` (`done_at` 2026-11-18T04:00:00Z, 3 days), phase `validation` |
| Points | the baseline's points `{ id, number, label, lat, lon, radius_m }` | m | "Point 1" | with the visit's plan (K3 §6; **inferred**) | Site 0174: four points |
| Baseline | K3's `{ recorded_at, by_name, point_count }`, plus `{ ended_at, phone, server, results[] }` (**inferred**, K7-Q8) or null | — | "17 Nov 2026 · 15:10 · Hamza Qureshi · Pixel 8 · Android 14" | with the visit when another phone took it, else the `lib/db` repositories | `.baselineOnly` and after: 15:10 to 15:52 on 17 Nov (K14's `sessionBaseline0174`), "North region speed test" |
| Your run | the latest saved session on this visit and its results | — | "18 Nov · 14:05 to 14:48"; "Saved on the phone" or "Synced at 14:51" | sessions and results in `lib/db`, the outbox in `lib/sync` [06c §6; K8 §5] | `.waitingForSync` and after (K14's `sessionAfter0174` times) |
| Distance from the baseline point | number | m | "9 m from the baseline point" | worked out on the phone | point 1 9 m, point 2 6 m, point 3 11 m, point 4 8 m |
| Verdict state | enum `baseline_phase`, `not_run`, `waiting_for_sync`, `waiting_for_window`, `checking`, `pass`, `fail`, `not_enough_data` | — | the `Pill` (section 8) | the first from the visit's `phase`; the next two worked out on the phone (**inferred**); the rest are D9's `verdict_state`, from the API [D9 §6] | one fixture each, below |
| Verdict | `{ verdict, decided_at, target { kpi_name, before, after, unit, result }, guards { held, worse_beyond }, field_joined, field_result { points[] } }`; point `{ name, test, before, after, difference, unit }` | the KPI's; Mbps, ms, s | "Passed"; "Judged 21 Nov 2026 · 07:05"; "PSCell change success · 74.5% to 92.0% · Improved" | `GET /v1/workspaces/{workspaceId}/verifications/{verificationId}` [DID · Endpoints], or a summary on the visit (K7-Q1); `field_result` is the DDL's [DID · Workflow] in D10's shape [D10 §6] | `.pass`: D10's `verificationPassed` (74.5% to 92.0%, p 0.001 [DID · Examples], judged 2026-11-21T04:05:00Z, four guards held) with the field block of `verificationWithField`; `.fail`: D10's `verificationFailed` (one guard worse beyond tolerance) |
| Last read | RFC 3339 | — | "Verdict as of 14:52" | the validation repository | `.waitingForWindow` |
| Zone | IANA zone | — | "Times in Asia/Riyadh" | `GET /v1/devices/me` [06c §5.4] | `deviceSessionFixtures.enrolled` |

Site 0174's fixture values, the same four points, "before · after":

| Point | Download | Upload | Latency | Web page load |
| --- | --- | --- | --- | --- |
| Point 1 | 96.4 Mbps · 182 Mbps | 18.2 Mbps · 31.4 Mbps | 34 ms · 22 ms | 2.8 s · 1.7 s |
| Point 2 | 88.1 Mbps · 170 Mbps | 16.5 Mbps · 29.8 Mbps | 38 ms · 24 ms | 3.1 s · 1.8 s |
| Point 3 | 72.6 Mbps · 149 Mbps | 12.9 Mbps · 25.1 Mbps | 41 ms · 27 ms | 3.4 s · 2.0 s |
| Point 4 | 64.9 Mbps · 138 Mbps | 11.2 Mbps · 23.6 Mbps | 44 ms · 29 ms | 3.7 s · 2.2 s |

`validationFixtures`, each with its clock from `apps/field/lib/mock/clock.fixtures.ts`:
- `.baselineOnly`: the change done at 07:00, no run yet; `clockFixtures.referenceMorning` (18 Nov 2026 · 08:40).
- `.waitingForSync`: the run saved at 14:49, offline; `clockFixtures.afternoon` (18 Nov 2026 · 15:00).
- `.waitingForWindow`: synced at 14:51, the window closing 21 Nov · 07:00; `clockFixtures.afternoon`.
- `.pass` and `.fail`: judged 21 Nov · 07:05; `clockFixtures.afterWindow` (21 Nov 2026 · 08:40).

**Scenarios** [06c §9]: the five fixtures; offline; slow; error (`problemFixtures.serverError`, 503, on the verdict read); no permission (`.forbidden`, 403); revoked (`.deviceRevoked`), with K8's names in `apps/field/lib/mock/problem.fixtures.ts`.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Run the validation | Primary or secondary "Run the validation" | Opens K5 on this visit, with the baseline's points and plan; the session belongs to the visit, so to the change (**inferred**, K7-Q8) | `field_sessions.record` | none | K5 opens | K5's states |
| View the verdict | Primary "View the verdict", once the API has returned one | Opens the verdict `Sheet`; offline it shows the last verdict read | the verdict read (K7-Q1) | none | The `Sheet` opens, its title focused | The verdict card's error state |
| Refresh | Pull to refresh | Reads the verdict state again; the phone's own run is local | as viewing | none | Live region "Verdict: {state}" when it changed | Offline: `Toast` "Offline. The verdict needs a connection." Error: the verdict card's error state |
| Open your run | The "Your run" row | Opens K6 for that session | anyone on the screen | none | K6 opens | — |
| Back to the visit | Primary, in the `baseline` phase | Returns to K3, where "Start the tests" records the baseline (K3-Q3) | anyone on the screen | none | K3 shows | — |

Without `field_sessions.record`, or without `record` in the visit's `allowed_actions`, "Run the validation" is disabled with the reason "Field engineers run the validation." [06 §8].

## 8. States

| State | When | Exact copy |
| --- | --- | --- |
| Not run yet | `.baselineOnly` | Title "Change validation"; subtitle "Site 0174 · CR-2291". Verdict: Pill "Not run yet"; "The change was done on 18 Nov · 07:00. Run the same tests at the same 4 points." Change rows "What" · "X2 link repaired on ring R-12"; "Reference" · "CR-2291"; "Done" · "18 Nov 2026 · 07:00"; "Window" · "3 days, to 21 Nov · 07:00"; line "Times in Asia/Riyadh". Points: "Before 96.4 Mbps" and "After" · "Not run yet". Runs: "Baseline" · "17 Nov 2026 · 15:10 · Hamza Qureshi · Pixel 8 · Android 14"; "Speed-test server" · "North region speed test". Button "Run the validation" |
| No baseline | the visit has none | Info `Banner`: "**No baseline for this change.** Nobody recorded one before it was done. Your results are kept, but the verdict can't compare them, so it uses the KPIs alone." Each "Before" · "—" with "No baseline" |
| Baseline phase | the visit's `phase` is `baseline` (K3's `.baselineVisit`) | Pill "Not run yet"; "The change is planned for {day} · {time}. Record the baseline on the visit first." Button "Back to the visit" |
| Run in progress | your run is still recording | Pill "Recording" (K4's); "Your run is still recording. Go back to it to finish the points." The "Your run" row opens K5 |
| Waiting for sync | `.waitingForSync` | Pill "Waiting for sync"; "Your results are on this phone. The verdict needs them on CellScribe, so they sync when back online." Points show "Before" and "After" values, no difference. "Your run" · "18 Nov · 14:05 to 14:48 · Saved on the phone". Button "Run the validation" (secondary) |
| Waiting for the window | `.waitingForWindow` | Pill "Waiting for the window" [D9]; "Your results are on CellScribe. It judges this change when its window closes on 21 Nov · 07:00 Asia/Riyadh." "Your run" · "Synced at 14:51" |
| Checking | the window has closed, no verdict yet | Pill "Checking" [D9]; "Comparing before and after. The verdict shows here when it's ready." [D10 §8] |
| Passed | `.pass` | Pill "Passed"; "Judged 21 Nov 2026 · 07:05. Your field results joined the verdict." Buttons "View the verdict", "Run the validation" |
| Failed | `.fail` | Pill "Failed"; the same line; compact critical `Banner`: "**This change failed.** The engineers who registered it have its rollback plan." (K7-Q2) |
| Not enough data | the verdict is `not_enough_data` | Outline Pill "Not enough data"; `NotEnoughData`: "Too few samples to judge, so CellScribe does not guess." [D10 §8] |
| Verdict sheet | "View the verdict" | Title "Verdict" and the Pill. Rows "KPI it should improve" · "PSCell change success · 74.5% to 92.0% · Improved"; "Guard KPIs" · "4 held · 0 worse beyond tolerance"; "Field results" · "Joined the verdict"; "Judged" · "21 Nov 2026 · 07:05". "Field results at the same points": per point and test "Before", "After", "Change", as the API gives them. Mist "Engineers see every KPI and cell on CellScribe." Button "Close" [D10 §8] |
| Offline | no connection to CellScribe | Info `Banner`: "**Offline.** The verdict needs a connection to CellScribe. Your results are safe on this phone." With a verdict read before: "Verdict as of {time}. It may have changed since." |
| After the window | a run started after `after_window_end` | Info `Banner`: "**The window closed on 21 Nov · 07:00.** Results taken now go to the engineers, who can run the comparison again." (K7-Q5) |
| Another phone | the baseline's model differs from this phone's | Info `Banner`: "**The baseline was taken on a {model}.** Different phones can read differently." (K7-Q6) |
| Another server | the speed-test server changed since the baseline | Warning `Banner`: "**The speed-test server changed since the baseline.** Results may not compare." [DID: "The same server before and after a change"] |
| Far from a point | a run's distance is beyond the point's radius | Mist line in the card, with a warning icon: "{n} m from the baseline point, beyond {radius} m" |
| Loading | first read | `Skeleton`s for the verdict card and one point card |
| Error | the verdict read fails, online | In the verdict card, `ErrorState`: "Couldn't load the verdict" · the shared cause line [06 §9] · "Your results are safe on this phone." · "Try again" |
| Not linked | the visit has no change | `EmptyState`: "This visit has no change to validate" · "Back to the visit" |
| No permission | no `field_sessions.record`, or 403 on the verdict | Info `Banner`: "**View only.** Field engineers run the validation." A 403 on the verdict: "Couldn't show the verdict. Your role can't read it." |
| Access changed, revoked | as K4 | K4's copy |

Not applicable: Partial data (the verdict's partial mark stays on D10), Validation (no form) and Waiting for approval (a verdict waits for none [D10 §8]). Stale is the "Verdict as of" line.

## 9. Overlays and emails

- No web overlay. The verdict `Sheet` (section 8).
- No email from the phone. A change registered from the change email gets its verdict in that thread as M6, sent by the API [D10 §9].
- The reminder to rerun the script is a phone notification (K2's spec sets reminders); no notification says the verdict is ready (K7-Q7).

## 10. Responsive behaviour

| Size | Behaviour |
| --- | --- |
| Compact, 360 × 640 | The verdict card stays above the fold; each test row keeps "Before" and "After" on two lines at the end |
| Standard, 412 × 915 | As section 4 |
| Large, 600 and wider | One column, at most 560 wide, centred [06c §9]; the `Sheet` keeps the same width |
| Landscape | The header shrinks to 48; the `Sheet` takes the full height |
| Font scale to 200 % | Test rows stack: the name, then "Before {value}", then "After {value}"; the action bar's buttons stack, primary on top |

## 11. Motion

- A new verdict state swaps the pill and the line without motion [06c §11]. The `Sheet` slides up; with reduce motion it fades. The refresh spinner is the system's; with reduce motion only the "Refreshing" text shows (**proposed**).

## 12. Accessibility

- The title is the heading; "Verdict", "The change", each "Point {k}" and "Runs" are headings. The verdict card is first in focus order, then the banner, the change, the points, the runs, the action bar.
- The pill reads its word ("Verdict: Waiting for sync"). Each test row reads "Download at point 1: before 96.4 megabits per second, after 182 megabits per second". A missing value reads "no baseline".
- One polite live region speaks a changed verdict state after a refresh ("Verdict: Passed"); errors use an alert. Nothing else is announced.
- The `Sheet` takes focus on its title, holds focus while open, and returns it to "View the verdict" on "Close" or back.
- 48 dp targets; contrast and sunlight as K4 §12: every verdict is an icon and a word [05 §3.3].

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (jest-expo and Testing Library unless marked Maestro) |
| --- | --- | --- |
| 1 | The baseline's values show per point and test, with when, by whom and on which phone | "K7 shows the baseline at the same points" |
| 2 | "Run the validation" opens K5 on this visit with the baseline's points | "K7 runs the validation at the baseline's points" |
| 3 | Before a verdict, after values show beside before values with no difference and no judgement | "K7 shows its own results without judging them" |
| 4 | Not run yet, waiting for sync, waiting for the window and checking show their copy | "K7 shows each state before the verdict" |
| 5 | Offline, K7 shows the phone's results and says the verdict needs a sync | "K7 explains that the verdict needs a sync" |
| 6 | Passed and failed show their pill and line; "View the verdict" opens the `Sheet` with the API's figures | "K7 shows a passed and a failed verdict" |
| 7 | Not enough data shows the outline pill and its line | "K7 shows not enough data" |
| 8 | No code on the phone computes a verdict or a difference | "K7 reads the verdict from the API only" (an import and function rule test) |
| 9 | The `Sheet` returns focus to "View the verdict" when closed | "K7 returns focus from the verdict sheet" |
| 10 | Baseline, run, save, sync and verdict flow end to end on an emulator with the mock API | Maestro: "K7 validates a change at four points" |

**Before the V1 build:**

- **K7-Q1 (architect) · Reading the verdict on the phone.** 07b gives `changes.read`, and so the verifications read, to Readers only. Options: (a) the assigned visit carries the change, the baseline and a verdict summary, under `visits.read`; (b) `changes.read` for field engineers, limited to changes linked to their visits; (c) a device read such as `GET /v1/devices/me/visits/{visitId}/validation`. Recommendation: (a).
- **K7-Q2 (user) · What the phone shows of a verdict.** (a) The pill, when it was judged, the KPI it should improve, a guard summary, and the field results per point with the API's differences; no confidence, which is still D10-Q5, and no rollback plan, since the engineers act on a fail [DID · Change validation, step 6]. (b) Also the rollback plan and the confidence. Recommendation: (a).
- **K7-Q3 (user) · Recording the baseline.** The plan has the engineer record a baseline before the change [PLAN · Validating a change, step 2], but the inventory gives K7 only "Run the validation". Options: (a) as K3-Q3 (a): "Start the tests" on K3 while the visit is in its `baseline` phase, the API marking the session; K7 serves the `validation` phase and sends the `baseline` phase back to K3; (b) K7 in a baseline form. Recommendation: (a), agreeing with K3. The architect's part (a planned change carrying its time) is settled below.
- **K7-Q4 (user) · The phone's own figures before the verdict.** (a) After values beside before values, with no difference and no judgement. (b) Also a difference worked out on the phone. (c) After values only. Recommendation: (a): figures, not a verdict [06c §1]. **Settled on 14 Dec 2026 by the user: (a), the figures show on K7.** This is an exception to ADR 0010 K3-Q5, recorded in ADR 0038 §9.
- **K7-Q5 (user) · Runs after the window closed** are kept and sent, with a note; the engineers can run the comparison again on D10 [D10 §8]. Recommendation: accept.
- **K7-Q6 (user) · Another phone or server** between the baseline and the run: K7 says so; the API decides. Recommendation: accept.
- **K7-Q7 (user) · Telling the phone a verdict is ready.** No source names such a notification. Recommendation: none in V1; K7 reads the verdict when opened and on refresh.
- **K7-Q8 (architect) · Which runs count, still open in part.** ADR 0010 settles the latest valid result per point and phase (K14-Q5, below) and a 50 m match for test points (K13-Q7). Not answered: a baseline taken on another phone downloading with the visit, and the point radius of K5-Q4 against that 50 m. A session reaches its change through the visit only [07b · 1; P8]. Background sync (FA-11, uploads only, at most every 15 minutes) bounds how long "Waiting for sync" lasts.

**Settled by ADR 0010 (20 Nov 2026):**
- **K7-Q3 (architect part) · ADR 0010 (K7-Q3, P128):** `workflow.change` gains `planned_at` and `status` (`planned`, `done`, `cancelled`); `done_at` is nullable and set exactly when the change is done. A deviation from the source's DDL (D9).
- **K7-Q8 (part) · ADR 0010 (K14-Q5):** a session carries `visit_id` and a `phase`; a verdict records the result IDs it used; retests append, and the latest valid result per point and phase counts.

**Settled in the group review (main thread, 20 Nov 2026):**
- Site 0174's validation of CR-2291 is at four points, as D10's `verificationWithField`, and K13 and K14 agree. Point 4's figures are proposed here, since D10 lists none; the other three keep their earlier values.
- The standard test runs four tests, so every point shows download, upload, latency and the web page load.
- The clocks are `referenceMorning`, `afternoon` and `afterWindow` in `apps/field/lib/mock/clock.fixtures.ts`.
- The phone is a Pixel 8 on Android 14.

**For a later step:**

- **Fixtures.** Proposed additions: `validationFixtures.checking`, `.notEnoughData` and `.noBaseline`, on `clockFixtures.afterWindow` for the first two. D9 now says its seeded cells for the change include NR_0174_1 to NR_0174_3 and NR_0412_1 to NR_0412_3. D10's `verificationWithField` lists no figures (see "Settled" below).
- **Contract (step 2.5).** The visit's change and baseline blocks; the verdict read for field engineers (K7-Q1).
