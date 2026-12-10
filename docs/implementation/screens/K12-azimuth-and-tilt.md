# K12 · Azimuth and tilt

Step 1C · 20 Nov 2026. A phone screen of the field app, written in the form of 06c §9. Sources in brackets use the tags of 06, line 5. **Inferred**, **proposed** and **decision** mean what they mean in 02; "confirmed" marks what a source names. The V2 sources say little: this spec keeps to what they say and puts every other question in section 13.

## 1. Identity

| | |
| --- | --- |
| ID and name | K12 · Azimuth and tilt [INV · K12] |
| Route | `/(app)/visits/[visitId]/azimuth`, expo-router, behind the device-token guard [06c §4]. Query `?cell=` for the chosen cell (**inferred**) |
| Release | V2, flag `field_kit` [06b · Flags; 02 · N9; INV · correction 4]. With the flag off, K3 and K10 show no link to it and the route is not rendered [06c §4] |
| Label | confirmed [INV · K12; PLAN · Functionality map, Investigation kit, "phone-sensor azimuth and tilt estimates"; PLAN · What it does, Investigate]. The planned azimuth is confirmed (`net.cell.azimuth_deg` [DID · Network]); no source holds a planned tilt (K12-Q1). The method, the accuracy statement, the sensors and the storage are **proposed** |
| Can see it | The field engineer the visit is assigned to, on their enrolled phone [07b · 4, `visits.read`; 06c §5] |
| Can act on it | Measure, save: the same person. 07b has no capability for K10 to K12 (K10-Q4) |

## 2. Reference

No board draws it [06c §9]. The readings follow the DID's "large live readings with the unit beside each" [DID · Built for the field] and the Type board's `text-reading`, 600 32/40 with tabular figures [05 §4.1], as K4's radio readings. Planned beside measured follows D4's "How serious" figures, a label over each value [patterns · D4], adapted to the phone kit.

## 3. Purpose, entry points and exits

Estimate where a cell's antenna points and how far it tilts, from the phone's own sensors, and set each estimate beside the cell's planned values, so a large error shows on site [INV · K12; PLAN · What it does].

- **What the phone can and can't do (proposed, K12-Q3).** Azimuth comes from the compass, which steel masts, cables and nearby antennas can pull by many degrees. Tilt comes from the motion sensors and reads the mechanical tilt of whatever the phone rests on; no phone can read electrical tilt. The screen says so in plain words and shows the spread of each reading, so nobody takes an estimate for a survey.
- **The phone records; the API judges** [06c §1]. The screen shows the difference from the planned value and passes no verdict (K12-Q2).
- **Entry points.** K3's cell list (an action per cell, inferred); K10's "Azimuth and tilt measured" item, "Measure".
- **Exits.** Back to the opener.

## 4. Layout

In dp from the theme [06c §8]; Daylight by default (P91).

1. **Safe area, then the header**, 56 high: back button (48 × 48), title "Azimuth and tilt", Mist line "Site {code}".
2. **Cell choice**, padding 16: the web kit's SegmentedControl, mirrored, one segment per cell of the site, each 48 high (`?cell=`).
3. **Banner slot**, padding 16: the accuracy statement (always), then offline, compass state or sensor messages.
4. **Scrolling body**, padding 16, gap 16:
   - **Readings**: two blocks side by side on a standard phone, stacked when they do not fit: "Azimuth" and "Tilt", each a label (12/16), the live value in `text-reading` with its unit, and under it "Planned {value}".
   - **Compass state**: a Pill, "Compass: good", "Compass: low" or "Compass: unreliable".
   - **How to hold the phone**: a disclosure row that opens three short steps.
   - **Result** (after Measure): a card with, for each angle, "Measured", "Spread", "Planned" and "Difference" as label and value lines.
   - **Saved for this cell**: earlier estimates on this visit, one ListRow each.
5. **Bottom action bar**, 64 high plus the bottom safe area, padding 8 × 16: primary large "Measure"; after a measurement, primary "Save" and secondary "Measure again", side by side, stacked at 200 % text.

## 5. Components

- **Phone kit** [06c §3]: Reading, Button (primary, secondary; large), Pill, Banner, ListRow, Sheet, EmptyState, and the web kit's SegmentedControl, Progress and Card, mirrored by name.
- No new component: the readings are the kit's Reading; no dial is drawn (K12-Q3).
- **Code home.** `apps/field/features/field-kit/`: `components/azimuth-screen.tsx`, `angle-readings.tsx`, `measure-result-card.tsx`, `saved-estimates.tsx`, `hold-the-phone.tsx`; `hooks/use-heading.ts` and `use-tilt.ts`, which read the sensors; `repositories/estimates-repository.ts`; `services/estimates-service.ts` (`.mock.ts`, `.http.ts`); `store/azimuth-store.ts`. The mean and spread are arithmetic on the samples, done on the phone; any judgement stays in the API.

## 6. Data

The cells and their planned values come with the visit [DID · Offline and sync, "cell lists download when assigned"]; estimates go to the outbox [06c §6]. Endpoints are **inferred** (K12-Q4). Fixtures in `apps/field/features/field-kit/mocks/azimuth.fixtures.ts`, on K13's shared visit to Site 0412.

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Visit header | `{ id, site_code }` | — | "Site 0412" | the visit download, `GET /visits` [DID · Endpoints] | `azimuthSite0412` |
| Cells | `{ id, name, planned_azimuth_deg or null, planned_tilt_deg or null }[]` | degrees | segments "NR_0412_1", "NR_0412_2", "NR_0412_3"; "Planned 120°"; null: "—" with "No planned azimuth on record" or "No planned tilt on record" | the visit's cell list; `azimuth_deg` [DID · Network]; tilt has no column (K12-Q1) | NR_0412_2 at 120°, D5's `cellNr04122`; NR_0412_1 at 0° and NR_0412_3 at 240° (**proposed**); every planned tilt null |
| Live heading | number, 0 to 359.9; `accuracy` 0 to 3 | degrees | "131°", whole degrees, tabular | `expo-location` heading, true north when the phone knows its place (in 06c §2's stack; to check when V2 is planned) | `readingsSteady`; `readingsUnreliable` |
| Live tilt | number, −90 to 90 | degrees | "4°", with a true minus below level | the motion sensors, `expo-sensors` (**proposed**, not in 06c §2, K12-Q5) | `readingsSteady` |
| Compass state | enum `good`, `low`, `unreliable`, `none` | — | the Pill | from the heading's accuracy (**inferred**) | `readingsSteady` (good); `readingsUnreliable`; `noCompass` |
| Measurement | `{ azimuth_deg, azimuth_spread_deg, tilt_deg, tilt_spread_deg, samples, seconds }` | degrees | "131° · spread ±3° over 3 seconds" | computed on the phone from the samples (**proposed**: 3 seconds, K12-Q3) | `measuredNr04122`: 131° ±3°, tilt 4° ±0.5° |
| Difference | number or null | degrees | "+11°" or "−6°" against the planned value; null without one | computed on the phone for display only | `measuredNr04122` (+11°) |
| Estimate | `{ id (UUIDv7), visit_id, cell_id, measurement, compass_state, north, measured_at, lat, lon, accuracy_m, phone_model }`; `north` `true` or `magnetic` | — | "Saved 10:06 {zone}" in the saved list | outbox → `POST /visits/{id}/estimates` (**inferred**, K12-Q4) | `estimateSaved` |
| Zone | IANA zone | — | named in the saved list | `GET /v1/devices/me` [06c §5.4] | "Asia/Riyadh" |

Scenarios [06c §9]: default `azimuthSite0412` with `readingsSteady`; `readingsUnreliable`; `noCompass`; `noLocation` (magnetic north); offline; access changed; revoked.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Choose a cell | A segment | Sets `?cell=`; the planned values and the saved list change; any result not saved is dropped | the assigned engineer | none | The segment is selected; TalkBack names the cell | — |
| Measure (the inventory's) | Primary "Measure" | Collects heading and tilt for 3 seconds with a Progress bar, then shows the result card. Refused while the compass is unreliable: the result shows tilt only | the assigned engineer | none | A short vibration where the system allows it; the result is announced | "Couldn't read the sensors. Try again." in a banner |
| Save (the inventory's) | Primary "Save" after a measurement | Writes the estimate to the local store and the outbox | the assigned engineer | none | Toast "Saved on the phone"; the estimate joins "Saved for this cell" | "Couldn't save the estimate. Try again." in a banner; the result stays |
| Measure again | Secondary "Measure again" | Drops the unsaved result and measures again | the assigned engineer | none | As Measure | As Measure |
| How to hold the phone | The disclosure row | Opens or closes the steps | the assigned engineer | none | — | — |

## 8. States

| State | When | Exact copy |
| --- | --- | --- |
| Default | the cells read, sensors on | Title "Azimuth and tilt"; line "Site {code}". Labels "Azimuth", "Tilt"; "Planned {value}°". Pill "Compass: good". Disclosure "How to hold the phone", steps (**proposed**, K12-Q3): "Stand clear of the mast if you can." · "For azimuth, hold the phone flat against the side of the antenna, its top edge pointing the way the antenna faces." · "For tilt, rest the phone's back flat against the antenna's front." Bottom bar "Measure" |
| Accuracy statement | always | Banner (info): "**These are estimates from the phone's sensors.** A steel mast or nearby cables can pull the compass by many degrees, and no phone can read electrical tilt. Use them to spot a large error, not to set an antenna." |
| Measuring | after "Measure" | "Measuring. Hold still." with the Progress bar |
| Result | after measuring | Card "Result · {cell}": "Azimuth" · "Measured {value}°" · "Spread ±{value}° over 3 seconds" · "Planned {value}°" · "Difference {value}°"; "Tilt", the same. Buttons "Save", "Measure again" |
| Compass low | accuracy low | Pill (warning) "Compass: low". Line "Move the phone in a figure eight to calibrate the compass, then measure." |
| Not enough data | the compass unreliable | Pill (critical) "Compass: unreliable". In place of the azimuth result, the outline Pill "Not enough data" and the line "The compass is unreliable here, so CellScribe doesn't estimate azimuth. Move away from metal, calibrate, and measure again." Tilt still measures |
| No compass | `noCompass` | Banner (warning): "**This phone has no compass,** so it can't estimate azimuth. Tilt still works." |
| No location | `noLocation` | Line under the azimuth: "Against magnetic north, since the phone doesn't know where it is." The estimate is saved with `north` `magnetic` |
| No planned value | planned null | "Planned —" with "No planned azimuth on record" or "No planned tilt on record"; the difference shows "—" |
| Offline | no network | Banner (info): "**Offline.** Measuring works without signal. Estimates sync when the phone is back online." |
| Empty | no estimate saved for this cell | Under "Saved for this cell": "None yet." |
| Error | the sensors fail to start | Banner (critical): "**Couldn't read the sensors.** Close the app and open it again. Nothing was lost." |
| Access changed | 403 or 404 at the last sync [06c §5.2, step 9] | Banner (warning): "**Your access changed.** Estimates stay on this phone, but they can't sync. Ask your admin." |
| Revoked | 401 `device-revoked` | The app wipes and opens K1 [06c §5.2, step 8] |
| Success | saved | The toast of section 7 |

Loading, Partial data, Stale, Validation and Waiting for approval do not apply: the cells are on the phone already, there is no form, and nothing waits for approval.

## 9. Overlays and emails

None. No web overlay and no email.

## 10. Responsive behaviour

| Size | Behaviour |
| --- | --- |
| Compact phone, 360 × 640 | The two readings side by side at 32/40; the cell segments scroll sideways if the names do not fit |
| Standard phone, 412 × 915 | As drawn in section 4 |
| Large screen, 600 and wider | One column, at most 560 wide, centred |
| Landscape | Readings and result side by side; the bottom bar stays. The heading is read for the phone's turned frame (inferred), so the value does not jump by 90° |
| Font scale up to 200 % | The readings stack; the segments wrap to two rows; the bottom bar's buttons stack; the accuracy banner wraps and stays first |

## 11. Motion

- Live readings change in place, at most four times a second, without motion; with reduce motion, they change once a second.
- The Progress bar fills over the 3 seconds; with reduce motion, it shows "Measuring. Hold still." with a count of the seconds left and no moving bar.

## 12. Accessibility

- TalkBack: each reading is labelled "Azimuth 131 degrees, planned 120 degrees" and is not a live region, so it does not speak at every change. The result card is announced once through a polite live region: "Azimuth 131 degrees, 11 more than planned, spread 3 degrees. Tilt 4 degrees."
- The compass Pill reads as words. The segments are a radio group named "Cell".
- The accuracy banner is first after the header in focus order, so it is heard before any number.
- Targets 48 dp; contrast AA in both themes, checked in sunlight on Daylight; the vibration follows the system's touch feedback setting.

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (jest-expo and Testing Library unless marked Maestro) |
| --- | --- | --- |
| 1 | With `field_kit` off, no link opens K12 and the route does not render | "K12 is hidden with the flag off" |
| 2 | The accuracy statement shows on every visit to the screen, before any reading | "K12 states its accuracy first" |
| 3 | Measure collects 3 seconds of samples and shows the mean, the spread, the planned value and the difference | "K12 measures azimuth and tilt" |
| 4 | An unreliable compass gives Not enough data for azimuth and still measures tilt | "K12 refuses an unreliable compass" |
| 5 | A missing planned value shows a dash with its reason, never zero | "K12 never shows a missing planned value as zero" |
| 6 | Save works offline and the estimate joins the saved list | "K12 saves an estimate offline" |
| 7 | No compass, no location, offline and access changed show their copy | "K12 shows its states" |
| 8 | TalkBack announces the result once, not every live change | "K12 announces the result once" |
| 9 | At 200 % font scale on a 360 × 640 phone the readings stack and nothing is cut off | "K12 fits a compact phone at 200 % text" |

**When V2 is planned:**

- **K12-Q1 (user, architect) · Planned tilt.** `net.cell` holds an azimuth but no tilt [DID · Network], and the site upload has no tilt column [02 · P27; J9]. Options: (a) add a mechanical tilt, and perhaps an electrical tilt, to the site upload and `net.cell`; (b) compare azimuth only, and record tilt with no planned value. Recommendation: (a), mechanical tilt only, since that is what a phone can estimate.
- **K12-Q2 (user) · Flagging a large difference.** No source sets a tolerance. Options: (a) show the difference only; (b) the API flags a difference beyond a workspace tolerance, shown on the web. Recommendation: (a) on the phone; (b) decided with the web view in K12-Q6.
- **K12-Q3 (user) · Method and wording.** The steps, the 3 seconds and the accuracy statement are proposed, to agree with the client's senior RF engineer. No dial is drawn; numbers only.
- **K12-Q4 (architect) · Storage and rights.** No table holds an estimate. Where it lives, with K10-Q4's capability, and whether planned values are judged against true north.
- **K12-Q5 (architect) · Sensor libraries.** Heading through `expo-location` (in 06c §2) and tilt through `expo-sensors` (not in it), checked against the Expo documentation then and added only with approval.
- **K12-Q6 (user) · Where estimates show on the web.** No web screen shows them. Options: D5's Overview beside the cell's azimuth, the visit report, or both. Recommendation: both, set with K10-Q5.
- **K12-Q7 (user) · iOS.** The DID's iPhone app runs tests, checklists, photos and notes [DID · iOS] and does not name azimuth and tilt. Recommendation: Android only in V2, as the source lists.

**For a later step:**

- **K12-Q8 · Contract.** The estimate upload, the planned values in the visit download, and the fields for the compass state and the north used.
