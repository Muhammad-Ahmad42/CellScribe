# K4 · Radio view

Step 1C, group K · 20 Nov 2026. A phone spec in the form of [06c §9](../06c-field-app.md). Sources in brackets use the tags of 06 and 06c; FA-n are 06c §11's open points. **Inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | K4 · Radio view [INV · K4] |
| Route | `/(app)/visits/[visitId]/radio`, in the `(app)` stack, with no tab bar; guard: device token [06c §4]. No query parameters |
| Release | V1, flag `field` [06c §4; 06b · Flags]. Android only [INV · K; ARCH · Decision 12]. The iOS app arrives in V2 [PLAN · Phasing] and shows this route's "needs an Android phone" state (section 8) |
| Label | confirmed [INV · K4; PLAN · Field app; DID · What the app records, Permissions, Built for the field, iOS]. The readings, the 5G mode, the NSA and neighbour caveats, the permissions with their fallbacks and battery-aware sampling are the sources'. Their copy, the sampling values, the pause rules, the sample's shape and the state pills are **proposed** |
| Can see it | A field engineer with an enrolled phone, on a visit assigned to them: `visits.read`, assigned only [07b · 4]. Only field engineers enrol phones (`devices.enroll`) [07b · 4] |
| Can act on it | Start a session, pause, resume, mark a point: `field_sessions.record`, field engineer [07b · 4], and `record` in the visit's `allowed_actions` [F3; K3 §1]. The phone reads its capabilities from `GET /v1/devices/me` and keeps the last answer for offline use [06c §5.4]; the API checks again when the session uploads |

## 2. Reference

No board exists for the phone [06c §9]. K4 follows the DID wireframe's middle screen, "Running: standard test", in `docs/sources/markdown/media/database-and-interface-design/image4.png`: a title, the line "Serving: NR_0412_2 · SA", the readings RSRP, RSRQ and SINR, "Neighbour cells", and one outlined action at the foot. The caption says "on the phone, live readings replace the bars" [DID · Wireframe], so K4 draws numbers with their units, not bars. K4 takes the readings and the neighbours; K5 takes the test progress.

## 3. Purpose, entry points and exits

Show the serving and neighbour cells live while a session records, so the engineer sees what the phone is attached to and how well, and can pause the recording or mark a point [INV · K4; DID · Screen map, Session].

**The session (proposed, shared with K5 to K7).**
- A session is one recording run on a phone during a visit [DID · Table catalogue]. While it records, radio samples and the location are written to the phone as they are taken [DID · What the app records].
- Its states are recording, paused, stopped (not saved yet), saved and synced; no signal is a condition while recording [DID · Built for the field]. "Stopped" is added by K6-Q1.
- K3's "Start the tests" opens K5, the wireframe's running screen, which starts the session as it opens (K3 §7; K5 §7). K3's "Radio view" opens K4, which offers "Start session" when none runs. K4 shows the same session's radio in full. Leaving K4 does not stop the session.
- "Stop session" on K5 stops recording and opens K6; "Save results" on K6 closes the session (K6-Q1).

**Entry points.** "Open radio view" on K5's radio strip; "Radio view" in K3's header, on Android only (K3 §4); the recording notification, which opens the screen the session was last on (inferred).

**Exits.** Back returns to the screen that opened K4, and the session keeps recording. A link to K4 for a visit that is not assigned to this person shows K3's not-found state (K3 spec).

## 4. Layout

Theme values in dp [06c §8, §9]. One column, inside the safe areas.

1. **Header** (`PageHeader`, phone form), 56 high: a back `IconButton` (48), the title "Radio view", the subtitle "Serving: {cell} · {mode}" as the wireframe draws it, and the session's state `Pill` at the end.
2. **Scrolling body**, padding 16, sections 24 apart:
   1. **Banner slot**: one `Banner` at a time, the most serious first (permission, location off, NSA anchor only, stale reading, access changed).
   2. **Serving cell** (`Card`, padding 16, gap 12): the cell's name in `text-section-heading`; a Mist line "PCI {pci} · {band} · {rat}"; the open-issue line when the visit gives one; then three `Reading`s in a grid: RSRP, RSRQ, SINR. A disclosure row "More readings" opens the rest (section 6).
   3. **Neighbour cells** (wireframe title): a heading with the count, then one `ListRow` per neighbour, 56 high: the name or "PCI {pci}", a Mist line with the band, and RSRP and RSRQ end-aligned with their units. The strongest first, eight at most, then "Show all {count}".
   4. **This session** (`Card`): `ListRow` label and value pairs: "Location" · "±{n} m"; "Sampling" · "Every {n} s · {reason}"; "Battery" · "{now}% · {used}% used since {time}"; "Recorded" · "{samples} samples · {points} points"; "Phone" · "{model} · Android {version}"; and the Mist line "Times in {zone}".
3. **Action bar** (`ActionBar`, proposed), padding 16 above the bottom inset: primary "Mark a point" and secondary "Pause" (or "Resume"), side by side, 48 high, 8 apart. With no session running, the primary is "Start session" and "Pause" is hidden.

## 5. Components

- **Phone kit** [06c §3]: `PageHeader` (phone form), `Card`, `ListRow`, `Pill`, `Banner`, `Sheet`, `Button` (primary, secondary, tertiary), `IconButton`, `EmptyState`, `ErrorState`, `Skeleton`, `Toast`, `Reading` (named in 06c §3, defined here).
- **Proposed: `Reading`** (`components/`, the Type board's live reading). Purpose: one live or recorded value with its label and unit. Variants: `lg`, the value in `text-reading` (600 32/40, tabular), for K4; `md`, the value in `text-figure-lg` (600 24/32, tabular), for K5's strip, K6 and K7. The unit sits beside the value in `text-figure-unit`, Mist; the label above in `text-label`. States: live; missing, "—" with a reason line in `text-meta`; not recorded (a Mist line "Not recorded" under it, while paused). Props: label, value (number or null), unit, spoken unit, precision, missing reason. It formats with a true minus sign and never animates a change. It extends the Type board's `text-reading` style and the Cards board's headline figure.
- **Proposed: `ActionBar`** (`components/`): the bottom bar 06c §9 names. One primary and at most one secondary `Button`, full width when alone, stacking when the font scale makes them wrap; it sits above the bottom inset and the keyboard. It extends the Buttons board's block buttons.
- **State pills (proposed, one map for K4 to K8):** Recording, `primary` with `circle-dot`; Paused, `neutral` with `circle-pause`; No signal, `warning` with `signal-zero`; Not saved yet, `neutral` with `circle-dashed`; Saved on the phone, `neutral` with `smartphone`; Synced, `success` with `cloud-check`. Icons map to lucide names in Phase 7. Each is an icon and a word [05 §3.3].
- **Code home**, feature `session` [06c §3]: `components/radio-view.tsx`, `serving-cell-card.tsx`, `reading-grid.tsx`, `more-readings.tsx`, `neighbour-list.tsx`, `session-facts.tsx`, `session-state-pill.tsx` (it moves to `components/` once K8 uses it [P39]), `permission-sheet.tsx`. Services: `services/radio-service.device.ts` (the telephony module) and `.mock.ts`; `services/location-service.device.ts` (`expo-location` with its foreground service) and `.mock.ts`; `services/sampling-policy.ts` (a pure function). Repositories: samples, points and sessions, which move to `lib/db` because K6 to K8 read them [P39]. Stores: `store/live-radio-store.ts` (the latest reading, at most one change a second) and `store/session-store.ts`. Hooks: `use-live-radio.ts`, `use-session-controls.ts`, `use-radio-permissions.ts`. Copy in the `session` namespace.
- **Data path** [06c §6]: telephony module events → radio service → samples repository (writes) and live radio store (the latest) → selector hooks → components. With mocks, the mock radio service replays `radioFixtures` once a second. No component imports the module, a service, a repository or a fixture.

## 6. Data

Readings come from the phone, not the API. Each value is taken from the Android class the DID names; a value the phone does not report (`CellInfo.UNAVAILABLE`) is null and shows a dash with its reason, never zero. Fixtures: `features/session/mocks/radio.fixtures.ts` · `radioFixtures`; the readings are **proposed** values in the right ranges and units.

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Serving cell name | string or null | — | "NR_0412_2". Null: the title "PCI {pci} · {band}" and the Mist line "Not in this visit's cell list" | Matched on the phone against the visit's cells, by cell identity, else by PCI and ARFCN within the site (ADR 0010 · K4-Q3 and P127: the cell table gains optional `eci` or `nci`, `pci` and `arfcn` from the site upload, V1; the phone matches offline; samples keep raw identities); the cells come with the visit from `GET /v1/workspaces/{workspaceId}/visits` [DID · Endpoints] | `visitsFixtures.today` (Site 0412: NR_0412_1 to NR_0412_3, PCIs 225, 226 and 227, also in K3's `visitsFixtures`) with `.nrSa` |
| Radio access | enum `nr`, `lte`, `none` | — | "NR" or "LTE" in the Mist line | `CellInfoNr`, `CellInfoLte` from `getAllCellInfo`, the registered one [DID] | `.nrSa` NR; `.nsaAnchorOnly` LTE; `.noSignal` none |
| 5G mode | enum `sa`, `nsa`, `lte`, `unknown` | — | "SA", "NSA", "LTE" after the name; spoken "5G standalone", "5G non-standalone", "LTE" | `TelephonyDisplayInfo` (Android 11 and later) with the data network type [DID]; the mapping is **inferred** | `.nrSa` SA; `.nsaAnchorOnly` NSA |
| PCI | integer, 0 to 1007 (NR), 0 to 503 (LTE) | — | "PCI 226" | `CellIdentityNr`, `CellIdentityLte` [DID] | `.nrSa` 226; `.nsaAnchorOnly` 112 |
| Band | string | — | "n78", "B3" | the cell identity's bands (Android 11 and later), else from the ARFCN on the phone (**inferred**) | n78 [D4 · cell]; B3 |
| ARFCN, TAC, cell identity | integers | — | More readings: "NR-ARFCN 636666", "TAC {n}", "Cell ID {n}", tabular | `CellIdentityNr`, `CellIdentityLte` [DID] | `.nrSa` |
| RSRP | integer or null | dBm | `lg` Reading "−88" "dBm" | NR SS-RSRP, LTE RSRP [DID] | `.nrSa` −88; `.nsaAnchorOnly` −92 |
| RSRQ | integer or null | dB | "−11" "dB" | NR SS-RSRQ, LTE RSRQ [DID] | −11; −10 |
| SINR | integer or null | dB | "14" "dB"; on LTE the Mist line "Reported as RSSNR" | NR SS-SINR, LTE RSSNR [DID; INV · K4 names SINR] | 14; 9 |
| CSI values | integers or null | dBm, dB | More readings, NR only | CSI-RSRP, CSI-RSRQ, CSI-SINR [DID] | `.nrSa` −86, −10, 15 |
| CQI | integer 0 to 15, or null | — | More readings, LTE only | `CellSignalStrengthLte` [DID] | `.nsaAnchorOnly` 10 |
| Timing advance | integer or null | — | More readings; NR from Android 14 only | `CellSignalStrengthLte`, `CellSignalStrengthNr` [DID] | `.nrSa` 7; `.nsaAnchorOnly` 3 |
| Neighbours | array `{ rat, pci, band, arfcn, name, rsrp, rsrq }` | dBm, dB | `ListRow`s, strongest RSRP first | the unregistered cells of `getAllCellInfo` [DID] | `.nrSa`: NR_0412_1 (PCI 225, −95 dBm, −13 dB), NR_0412_3 (227, −101, −15), PCI 318 (−108, −17); `.noNeighbours`: none |
| Open issue | `{ kpi_name, severity }` or null | — | "Open issue · {kpi_name}" with the severity `Pill` | the visit's "cells and their open issues" [DID · Screen map, Visit]; the shape **inferred** | `visitsFixtures.today`: NR_0412_2, PSCell change success, Critical [D4] |
| Location | `{ lat, lon, accuracy_m, speed_mps }` | m | "±6 m" | the fused location provider through `expo-location` [DID] | `.nrSa` (point 1 of the visit, ±6 m) |
| Sampling | `{ interval_s, reason }`, reason `moving`, `still`, `battery` | s | "Every 1 s · moving" | `sampling-policy` on the phone (**proposed**, K4-Q1) | `.nrSa` 1 s, moving |
| Battery | `{ start_pct, now_pct, saver }` | % | "82% · 6% used since 08:31" | `expo-battery` [06c §2] | 88 at the start, 82 now |
| Recorded | integers | samples, points | "412 samples · 2 points" | samples and points repositories | `.nrSa` |
| Session state | enum `recording`, `paused`, `stopped`, `saved`, `synced` | — | the state `Pill` | `session-store` | `testsFixtures.running` (recording) |
| Phone | `{ model, os_version }` | — | "Pixel 8 · Android 14" | `expo-device` [06c §2] | `deviceSessionFixtures.enrolled` |
| Zone, capabilities, flags | IANA zone; strings | — | "Times in Asia/Riyadh"; gates the actions | `GET /v1/devices/me` [06c §5.4] (**inferred**) | `deviceSessionFixtures.enrolled` ("Asia/Riyadh"); clock `apps/field/lib/mock/clock.fixtures.ts` · `clockFixtures.referenceMorning` (18 Nov 2026 · 08:40) |

**Upload.** `POST /v1/workspaces/{workspaceId}/sessions/{sessionId}/samples` [DID · Endpoints], in batches, idempotent by sample ID, after the session itself (`POST …/sessions` [DID]) and once it is saved (K6-Q1). A sample (**proposed** shape, fixed with the contract): `{ id (UUIDv7 made on the phone [DID · Offline and sync]), taken_at (UTC), location, rat, mode, serving { …the fields above }, neighbours[], point_id }`. It never carries an IMSI, an IMEI or a phone number [DID; ARCH · Privacy]. A marked point is a point row plus the sample taken at that moment (**proposed**: no endpoint of its own).

**Scenarios** [06c §9]: default `.nrSa`; `.nsaAnchorOnly`; `.noNeighbours`; `.noSignal`; offline; slow (the first reading after 3 s); error (the module fails to start); permissions refused; access changed and revoked with `apps/field/lib/mock/problem.fixtures.ts` · `problemFixtures.forbidden` and `.deviceRevoked` (K8 §6's names).

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Start session | Primary "Start session", shown only when none runs | The permission steps below, then a session row, the foreground service and its notification, and the radio listener; recording begins | `field_sessions.record` | none | The pill turns "Recording"; the live region says "Recording started" | Permission refused: its state (section 8). The service fails: alert `Toast` "Couldn't start recording. Try again." |
| Pause | Secondary "Pause" | Samples and location stop being written; the notification changes; the readings keep updating on screen, each marked "Not recorded" | as above | none: it can be undone | Pill "Paused"; live region "Recording paused" | Alert `Toast` "Couldn't pause. Try again." |
| Resume | Secondary "Resume" | Recording continues in the same session | as above | none | Pill "Recording"; live region "Recording resumed" | Alert `Toast` "Couldn't resume. Try again." |
| Mark a point | Primary "Mark a point" | A point "Marked point {n}" is written with its place, accuracy, time and the sample taken at that moment; it shows in K6 and K14 | as above | none | `Toast` "Marked point {n} · {time}"; live region the same | No location: the point is kept without a place, `Toast` "Marked point {n} has no location. Its readings are kept." Write fails: alert `Toast` "Couldn't mark the point. The phone may be short of space." |
| Show all neighbours | Tertiary "Show all {count}" | The list shows every neighbour | anyone on the screen | none | Focus stays on the button, now "Show fewer" | — |
| More readings | The disclosure row | Opens or closes the extra values | anyone | none | — | — |
| Allow a permission | "Continue" in the permission `Sheet` | Android's own dialog | — | — | The next step runs | Its refused state |
| Open settings | "Open settings" in a refused state | Android's app or location settings | — | — | Back on K4, the state is checked again | — |

- **Pause while a test runs** is disabled, with the reason "A test is running. Stop it first, so its readings stay complete." (**proposed**, K4-Q2): a test's results need the radio readings taken at the same moment [INV · K6].
- **The permission steps** run when the first session starts, each only when needed [DID · Permissions]: location services on; then precise location, after a `Sheet` that explains it; then phone state, on phones that need it for some details. Background location is never asked (06c §7; K4-Q5). Notifications are asked when the first visit is assigned (K2 spec), not here.
- **Battery-aware sampling** (**proposed** values, K4-Q1) [DID · Built for the field]: a sample every 1 s while moving; every 5 s once the phone has been still for 30 s; at 20 % battery or less, or with battery saver on, every 5 s moving and every 15 s still. Still means under 1 m/s and under 10 m from the last sample. Some phones report cells less often than asked; K4 shows what arrives.
- Without `field_sessions.record`, "Start session", "Pause" and "Mark a point" are disabled with the reason "Field engineers record sessions." [06 §8].

## 8. States

| State | When | Exact copy |
| --- | --- | --- |
| Recording | a session records (`.nrSa`) | Title "Radio view"; subtitle "Serving: NR_0412_2 · SA"; Pill "Recording". Readings labelled "RSRP", "RSRQ", "SINR". Section "Neighbour cells · 3". Rows "Location", "Sampling", "Battery", "Recorded", "Phone"; line "Times in Asia/Riyadh". Disclosure "More readings". Buttons "Mark a point", "Pause" |
| Not recording | K4 opened with no session running | Pill "Not recording". The readings show live, each with "Not recorded". Buttons "Start session" only |
| Waiting for the first reading | the listener has started, nothing has arrived (slow) | `Skeleton`s for the name and the three readings; the line "Reading the cells around you." |
| Paused | after "Pause" | Pill "Paused". Info `Banner`: "**Recording paused.** Readings still show here but aren't saved. Resume to record again." Button "Resume" |
| No signal | no registered cell (`.noSignal`) | Pill "No signal"; subtitle "Serving: none". The card: "No serving cell" · "The phone isn't attached to a cell here. Recording goes on, so the gap shows in the results." Readings "—" with "No signal" |
| NSA, anchor only | mode NSA and no NR cell reported (`.nsaAnchorOnly`) | Subtitle "Serving: PCI 112 · B3 · NSA". Info `Banner`: "**5G NSA, LTE anchor only.** This phone doesn't report the 5G leg, so only the LTE anchor is recorded." In More readings, NR values "—" with "Not reported by this phone" [PLAN · Feasibility; DID] |
| No neighbours | an empty neighbour list (`.noNeighbours`) | Section "Neighbour cells · 0"; line "No neighbour cells reported. Some phones never report them; others report none when none are in range." [PLAN · Feasibility, "where the phone's chipset reports them"] |
| Not in the cell list | no match in the visit's cells | Title "PCI {pci} · {band}"; Mist "Not in this visit's cell list" |
| A value not reported | one reading null | "—" with "Not reported by this phone"; timing advance on NR before Android 14: "Needs Android 14 or later"; the 5G mode before Android 11: "Needs Android 11 or later" |
| Stale reading | no new reading for 10 s (**proposed**) | Warning `Banner`: "**Last reading {time}.** This phone is reporting slowly. Recording goes on." |
| Location, first ask | the first session starts | `Sheet` title "Allow precise location"; body "CellScribe reads the cells around you and records where each reading was taken. It records only while a session runs, and shows a notification while it does."; buttons "Continue", "Not now" |
| Location refused | precise location denied, or approximate only | `EmptyState`: "Sessions need precise location" · "Android only shares cell readings with apps that have precise location. Without it, CellScribe can't record a session." (approximate only adds "Approximate location isn't enough.") · "Open settings" [DID · Permissions: "Sessions cannot run, and the app explains why"] |
| Location off | the phone's location setting is off | `EmptyState`: "Location is off on this phone" · "Turn it on to record a session." · "Open location settings" |
| Phone state, first ask | the first session, on phones that need it | `Sheet` title "Allow phone state"; body "Some phones need it to report the 5G mode and some cell details. Android calls it 'make and manage phone calls'. CellScribe makes no calls and never reads your number, IMEI or IMSI."; buttons "Continue", "Skip" (the dialog's wording is **inferred**, checked in Phase 7) |
| Phone state refused | denied | Once, info `Banner`: "**Some details are skipped.** Without phone state, this phone doesn't report the 5G mode." The affected values "—" with "Needs phone state" [DID · Permissions: "Only those details are skipped"] |
| Notifications off | notifications refused earlier | Info line in "This session": "Notifications are off, so the recording notice shows only in Android's list of active apps." (**inferred**, checked in Phase 7) |
| Low battery | 20 % or less | Row "Sampling" · "Every 5 s · battery low" |
| Offline | no connection to CellScribe | Info line in "This session": "Offline. Everything is saved on this phone and syncs later." Nothing else changes: K4 needs no connection [DID · Screen map, Session: "Offline · Yes"] |
| Needs an Android phone | the iOS app (V2) | `EmptyState`: "Radio readings need an Android phone" · "iPhones don't let apps read cell signal measurements. Speed and latency tests still work here." · "Run tests" (K5) [DID · iOS] |
| Error | the telephony module fails to start or stops | `ErrorState`: "Couldn't read the radio" · "The phone stopped reporting cells. Nothing recorded so far was lost." · "Try again" |
| No permission | no `field_sessions.record` | Info `Banner`: "**View only.** Field engineers record sessions." The buttons are disabled with that reason |
| Access changed | a 403 on a device call [06c §5.2, step 9] | Warning `Banner`: "**Your access to North region changed.** Results stay on this phone and don't upload." Recording goes on |
| Revoked | 401 `device-revoked` | The app wipes and opens K1 [06c §5.2, step 8] |

Not applicable: Empty (a cell list is not needed to read the radio), Partial data, Not enough data, Waiting for approval and Validation. Stale applies to the readings only, as above.

## 9. Overlays and emails

- No web overlay: the O IDs belong to the web app. K4 opens the permission `Sheet`s and Android's own permission dialogs.
- **The recording notification** (Android foreground service of type location [PLAN · Feasibility, Android 14]; copy **proposed**), on a quiet channel "Field sessions" with no sound: recording, "Recording · site {site}" with "Readings and location are recorded until you stop the session."; paused, "Paused · site {site}" with "Nothing is recorded. Open CellScribe to resume." No signal does not change it. Tapping it opens the session.
- No email.

## 10. Responsive behaviour

| Size | Behaviour |
| --- | --- |
| Compact, 360 × 640 | The three readings stay in one row while each value and unit fit on one line; otherwise one reading per row, the label at the start and the value at the end. Neighbour rows keep RSRP and drop RSRQ to the Mist line |
| Standard, 412 × 915 | As section 4: the readings in one row, the neighbour rows with both values |
| Large, 600 and wider | One column, at most 560 wide, centred [06c §9] |
| Landscape | The header shrinks to 48; the body scrolls between the header and the action bar; one column at most 560 wide, centred |
| Font scale to 200 % | Readings go one per row, the unit beside the value; labels never truncate; the action bar's buttons stack, primary on top; neighbour rows grow in height |

## 11. Motion

- New readings replace the old with no transition, no count-up and no colour flash; the grid's layout does not move as digits change, since figures are tabular [06c §8, §11].
- The recording pill does not pulse. The `Toast` slides up over the token's panel duration; with reduce motion it fades. The `Sheet` slides up; with reduce motion it fades. "More readings" opens without motion. Skeletons hold still under reduce motion.

## 12. Accessibility

- **Headings and order.** The title is the screen's heading; "Serving cell", "Neighbour cells" and "This session" are headings. Focus order: back, the state pill, the banner, the serving card, the neighbours, "This session", then the action bar.
- **Readings without noise.** No reading sits in a live region. The serving card is one focusable group whose label is built when it gains focus: "Serving cell NR_0412_2, 5G standalone. RSRP minus 88 decibel milliwatts. RSRQ minus 11 decibels. SINR 14 decibels." A focused reading is not read again on each new sample; swiping back onto it reads the current values. Neighbour rows read "NR_0412_1, PCI 225, RSRP minus 95 decibel milliwatts, RSRQ minus 13 decibels".
- **What is announced.** One hidden polite live region (`accessibilityLiveRegion="polite"`) speaks changes of state only: recording, paused, resumed, signal lost, signal back, a new serving cell ("Serving cell now NR_0412_3"), a point marked. At most one announcement every 10 s; changes inside that window merge into one sentence that keeps the latest. Actions the person took are announced at once.
- **Targets and roles.** 48 dp targets, 8 apart; buttons have `button` roles and names that say what they do; the disclosure is `button` with its expanded state.
- **Sunlight and contrast.** Daylight is the default (P91): readings in the text colour on solid surfaces (18.3:1), units and labels in Mist (5.8:1) [05 §3.5]; weight 600 for values. No meaning rests on colour: states are pills with an icon and a word, and readings carry no good or poor colour (K4-Q6). Both themes meet AA.

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (jest-expo and Testing Library unless marked Maestro) |
| --- | --- | --- |
| 1 | The serving cell shows its name, PCI, band, mode, and RSRP, RSRQ and SINR with units and a true minus sign | "K4 shows the serving cell's readings with units" |
| 2 | A reading the phone does not report shows a dash with its reason, never zero | "K4 shows a missing reading as a dash with its reason" |
| 3 | With NSA and no NR cell, the anchor-only banner shows and NR values read "Not reported by this phone" | "K4 explains a phone that reports only the LTE anchor" |
| 4 | With no neighbours, the count is 0 and the line explains why | "K4 explains an empty neighbour list" |
| 5 | With no signal, the pill reads "No signal" and recording goes on | "K4 keeps recording with no signal" |
| 6 | Pause stops writing samples and Resume starts again in the same session; Pause is disabled while a test runs | "K4 pauses and resumes recording" |
| 7 | Mark a point writes a point with its place, time and sample, and works offline | "K4 marks a point offline" |
| 8 | Precise location is asked when the first session starts; refused, the session cannot start and the screen says why | Maestro: "K4 asks for precise location when the first session starts" |
| 9 | Phone state refused skips only the affected details | "K4 skips details without phone state" |
| 10 | Sampling follows the policy for moving, still and low battery | "K4 slows sampling when still or on low battery" |
| 11 | The live region speaks state changes only, at most once every 10 s | "K4 announces state changes without reading every sample" |
| 12 | Components never import the telephony module, a service, a repository or a fixture | "K4 reaches the radio through its service and store" (an import rule test) |
| 13 | The iOS build shows "Radio readings need an Android phone" | "K4 shows the Android-only state on iOS" |
| 14 | At 360 dp and 200 % font scale nothing truncates or overlaps | Maestro: "K4 fits a compact phone at 200 % font scale" |

**Before the V1 build:**

- **K4-Q1 (user) · Sampling values.** The DID asks for slower sampling when still or on low battery, but gives no values. Proposed: 1 s moving; 5 s still; at 20 % or less, or with battery saver, 5 s moving and 15 s still. Recommendation: accept, and tune them on the tested phones.
- **K4-Q2 (user) · Pause rules.** (a) Pause is disabled while a test runs, and readings keep showing while paused, marked "Not recorded". (b) Pause also stops a running test. Recommendation: (a), so every test keeps its radio readings.
- **K4-Q4 (user) · The tested-phone list.** The plan keeps "a tested-phone list" [PLAN · Risks] but says nowhere where it lives. Options: (a) CellScribe keeps it, and K4 adds "This phone model hasn't been tested yet. Some readings may be missing." (b) Internal only. Recommendation: (a), with the list served by the API.
- **K4-Q6 (user) · Colour on readings.** No source sets good or poor limits for RSRP, RSRQ or SINR. Recommendation: no colour in V1; limits, if wanted, come later from workspace settings.
- **K4-Q7 (user) · The state pills.** The map in section 5, with Recording as the `primary` pill, which is not a status [05 §3.3]. Recommendation: accept; K5 to K8 use it.
- **K4-Q8 (user) · Marked points.** Named "Marked point {n}", apart from the plan's "Point {k}", with no note in V1, since notes arrive with K10 in V2. Recommendation: accept.

**Settled by ADR 0010 (20 Nov 2026):**
- **K4-Q3 · ADR 0010 (P127, V1):** the cell table gains optional `eci` or `nci`, `pci` and `arfcn` from the site upload (J9), extending P27; the phone matches offline; samples keep raw identities. Needs input: a sample site export.
- **K4-Q5 · ADR 0010:** accepted; no background location permission. Check on Android 10 in Phase 7.

**Settled in the group review (main thread, 20 Nov 2026):**
- Site 0412's cells carry PCIs 225, 226 and 227, in K3's `visitsFixtures` as well.
- The phone is a Pixel 8 on Android 14.
- The iOS state stays as drawn: the route shows "Radio readings need an Android phone" and is not hidden (06c §4).
- Problem fixtures come from `apps/field/lib/mock/problem.fixtures.ts`.

**For a later step:**

- The sample's shape, the batch size and the upload order, with FA-12, at the contract step (2.5).
- The telephony module's events and fields, the minimum Android version (P92, Android 10), and the Android documentation checks named above, in Phase 7.
- `Reading` and `ActionBar` join the phone kit's gallery before any screen uses them.
