# K10 · Visit checklist

Step 1C · 20 Nov 2026. A phone screen of the field app, written in the form of 06c §9. Sources in brackets use the tags of 06, line 5. **Inferred**, **proposed** and **decision** mean what they mean in 02; "confirmed" marks what a source names. The V2 sources say little: this spec keeps to what they say and puts every other question in section 13.

## 1. Identity

| | |
| --- | --- |
| ID and name | K10 · Visit checklist [INV · K10] |
| Route | `/(app)/visits/[visitId]/checklist`, expo-router, behind the device-token guard [06c §4] |
| Release | V2, flag `field_kit` [06b · Flags; 02 · N9; INV · correction 4]. With the flag off, K3 shows no checklist row and the route is not rendered [06c §4] |
| Label | confirmed [INV · K10; PLAN · Functionality map, Investigation kit; DID · Screen map, Visit: "tick checklist items, add notes"]. The items, where ticks are kept and how they sync are **inferred** or **proposed** |
| Can see it | The field engineer the visit is assigned to, on their enrolled phone [07b · 4, `visits.read`; 06c §5] |
| Can act on it | Tick an item, add a note: the same person. 07b has no capability for K10 to K12 (K10-Q4) |

## 2. Reference

No board draws a phone checklist [06c §9]. It follows D4's "Suggested actions", a checklist of rows with a checkbox each [patterns · D4], adapted to the phone kit, and the DID's visit wireframe, which draws "Checklist" with a progress bar on the visit [DID · Wireframe, `docs/sources/markdown/media/database-and-interface-design/image4.png`]. The note sheet follows the phone sheet of the Glass board, solid on the phone (P91).

## 3. Purpose, entry points and exits

Work through the checklist for a site or complaint visit: tick each item as it is done and add a note where something needs saying, all without signal [INV · K10; PLAN · What it does, Investigate: "fills the checklist"].

- **Entry points.** K3's "Checklist" row, with its progress (inferred from the wireframe).
- **Exits.** Back to K3; an item's "Add a photo" opens K11 with `?item=`; the azimuth item's "Measure" opens K12. The offline banner's count opens K8.
- **Ticks and notes** are saved on the phone at once, each with a UUIDv7, and upload with the visit's other items [DID · Offline and sync; 06c §6].

## 4. Layout

In dp from the theme [06c §8]; Daylight by default (P91).

1. **Safe area, then the header**, 56 high: back button (48 × 48), title "Checklist", Mist line "{site} · {reason}".
2. **Progress row**, padding 16: "{done} of {total} done" in `text-body-mobile` and the Progress bar, 8 below.
3. **Banner slot**: offline, finished visit or access changed, padding 16.
4. **Scrolling body**, padding 16, one list: each item a row at least 56 high: the checkbox target (48 × 48) at the start, the item's text (16/24), then Mist lines for the time ticked, the note's first line and "{n} photos"; a "More" target (48 × 48) at the end opens the item sheet.
5. **Bottom action bar**, 64 high plus the bottom safe area, padding 8 × 16: secondary large "Add a note to the visit" at full width.
6. **Sheet** (on demand): the item, or the visit, with a note field, "Add a photo" (items only), "Save note" (primary) and "Close".

## 5. Components

- **Phone kit** [06c §3]: Button (primary, secondary; large), ListRow, Pill, Banner, Sheet, EmptyState, and the web kit's Checkbox, Progress, Field and Textarea, mirrored by name.
- No new component.
- **Code home.** `apps/field/features/field-kit/`: `components/checklist-screen.tsx`, `checklist-item-row.tsx`, `checklist-progress.tsx`, `item-note-sheet.tsx`; `repositories/checklist-repository.ts` (SQL on the local store); `services/checklists-service.ts` (`.mock.ts`, `.http.ts`); `store/checklist-store.ts`; `hooks/use-checklist.ts`; `schemas/note.ts`. The route file `app/(app)/visits/[visitId]/checklist.tsx` only composes.

## 6. Data

The phone reads the checklist from its local store, filled when the visit downloads; ticks and notes go to the outbox [06c §6]. Every endpoint is **inferred** (K10-Q4). Fixtures in `apps/field/features/field-kit/mocks/checklists.fixtures.ts`, on K13's shared visits. Features never import each other, so these fixtures repeat the visit's site and reason [06c §3].

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Visit header | `{ id, site_code, reason, kind, finished }` | — | "Site 0412 · Open issue on NR_0412_2" | the visit download, `GET /visits` [DID · Endpoints] | `checklistSite0412`; `checklistComplaint0388` ("Site 0388 · Complaint · Canal Street") |
| Checklist | `{ id, name, version, kind }`; `kind` `site` or `complaint` | — | the header's count | the visit download → `checklist` (**inferred**) | `checklistSite0412` (site); `checklistComplaint0388` (complaint) |
| Items | `{ id, position, text, links_to }[]`; `links_to` `photos`, `azimuth` or null | — | 16/24 text; wraps | `checklist.items` (**inferred**; texts **proposed**, K10-Q1) | Site: "Site access and safety checked", "Antennas and mounts look intact", "Cables and connectors checked", "Power and battery backup checked", "Photos of each sector taken" (photos), "Azimuth and tilt measured" (azimuth). Complaint: "Reached the place in the complaint", "Standard test run at the place", "Signal checked indoors, if the customer is indoors", "Photos of the place taken" (photos) |
| Tick | `{ id, item_id, done, at }`, an event with a UUIDv7 | — | "Ticked 09:52 {zone}" | outbox → `POST /visits/{id}/checklist-events` (**inferred**) | `checklistSite0412`: three ticked, 09:41 to 09:52 |
| Note | `{ id, item_id or null, text, at }`, 1 to 2,000 characters | — | first line in Mist; the whole in the sheet | outbox → `POST /visits/{id}/notes` (**inferred**; `field.photo` holds "photos and notes" [DID · Table catalogue]) | one note on "Cables and connectors checked": "Connector on sector 2 is loose. Tightened it." |
| Photo count | integer per item | photos | "{n} photos" | the local store, from K11 | `checklistSite0412` (2 on "Photos of each sector taken") |
| Outbox | count waiting | items | "{n} waiting to sync" | the local store [06c §6] | `outboxWaiting` (4) |
| Zone | IANA zone | — | named in the sheet's time line | `GET /v1/devices/me` [06c §5.4] | "Asia/Riyadh" |

Scenarios [06c §9]: default `checklistSite0412`; `checklistComplaint0388`; `checklistNone` (a change validation); `checklistFinished`; offline; slow network; access changed; revoked.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Tick an item (the inventory's) | The item's checkbox | Writes a tick event to the local store and the outbox; the row shows the time; the progress moves | the assigned engineer | none | The box is checked; TalkBack says "Ticked, {item}" | "Couldn't save the tick. Try again." in a banner; the box goes back |
| Untick | The checked box | Writes an untick event (**proposed**: allowed until the visit is finished, K10-Q3) | the assigned engineer | none | "Not ticked, {item}" | As above |
| Add a note (the inventory's) | "More" on an item, or "Add a note to the visit" | Opens the sheet with the note field; focus in the field | the assigned engineer | none | — | — |
| Save note | Primary "Save note" in the sheet | React Hook Form and Zod check it, then write it to the local store and the outbox; the sheet closes | the assigned engineer | none | Toast "Note saved on the phone"; the row shows the note's first line | Messages under the field; input kept |
| Add a photo | "Add a photo" in an item's sheet | Opens K11 with `?item=` | the assigned engineer | none | K11 opens | Hidden when the item does not ask for photos |
| Measure | "Measure" on the azimuth item | Opens K12 | the assigned engineer | none | K12 opens | — |
| Open the sync queue | "{n} waiting to sync" in the offline banner | Opens K8 | the assigned engineer | none | K8 opens | — |

## 8. States

| State | When | Exact copy |
| --- | --- | --- |
| Default | the checklist read | Title "Checklist"; line "{site} · {reason}". "{done} of {total} done". Rows as section 6; Mist "Ticked {time}", "{n} photos". Bottom bar "Add a note to the visit". Sheet: title "{item}" or "Note for the visit"; field "Note" · "{n} of 2,000 characters"; buttons "Add a photo", "Save note", "Close" |
| Offline | no network | Banner (info): "**Offline.** Ticks and notes are saved on this phone and sync when it's back online." with "{n} waiting to sync" |
| All done | every item ticked | Progress "{total} of {total} done"; Mist under it "Checklist done." |
| Empty | `checklistNone` | EmptyState: "No checklist for this visit" · "Checklists are for site and complaint visits." |
| Finished visit | `checklistFinished` | Banner (info): "This visit is finished, so its checklist can't change." Boxes are read only |
| Loading | the local read is slow (slow scenario) | Six rows in skeleton |
| Error | the local store can't be read | EmptyState with the critical icon: "Couldn't open the checklist" · "Nothing was lost. Close the app and open it again." · "Try again" |
| Validation | the note check fails | "Write a note, or close this."; "Keep the note to 2,000 characters." Input kept |
| Access changed | 403 or 404 at the last sync [06c §5.2, step 9] | Banner (warning): "**Your access changed.** Ticks and notes stay on this phone, but they can't sync. Ask your admin." |
| Revoked | 401 `device-revoked` | The app wipes and opens K1 [06c §5.2, step 8] |
| Success | a note saved | The toast of section 7 |

Partial data, Not enough data, Stale and Waiting for approval do not apply: the checklist arrives whole with its visit, and nothing on it waits for approval.

## 9. Overlays and emails

The item and note Sheet only. No web overlay and no email.

## 10. Responsive behaviour

| Size | Behaviour |
| --- | --- |
| Compact phone, 360 × 640 | One column; the header's line truncates; the bottom bar keeps one button |
| Standard phone, 412 × 915 | As drawn in section 4 |
| Large screen, 600 and wider | One column, at most 560 wide, centred; the sheet as wide as the column |
| Landscape | The header and the bottom bar stay; the list scrolls between them; the sheet takes the full height |
| Font scale up to 200 % | Rows grow and text wraps; the checkbox stays 48 × 48 at the row's top; the header's line wraps to two lines; the bottom bar grows with its label |

## 11. Motion

- A tick draws its check over the short duration from the theme, and the progress bar moves over the same; with reduce motion, both change at once.
- The sheet slides up over the panel duration; with reduce motion, it fades.

## 12. Accessibility

- TalkBack: each checkbox has `accessibilityRole="checkbox"`, `accessibilityState` checked, and the item's text as its label; the row offers "Add a note" and "Add a photo" as `accessibilityActions`. The progress bar has `accessibilityRole="progressbar"` with "{done} of {total} done".
- Focus order: back, title, progress, banner, items, bottom bar. The sheet takes focus on open and returns it to its trigger on close.
- The offline banner is a polite live region (`accessibilityLiveRegion="polite"`); errors are assertive.
- Targets 48 dp with 8 between them [06c §8]; contrast AA in both themes, checked in sunlight on Daylight.

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (jest-expo and Testing Library unless marked Maestro) |
| --- | --- | --- |
| 1 | With `field_kit` off, K3 shows no checklist row and the route does not render | "K10 is hidden with the flag off" |
| 2 | Ticking an item offline saves it with its time and moves the progress, and it survives a restart | "K10 ticks an item offline"; Maestro: "K10 ticks items offline and syncs them" |
| 3 | A note of 1 to 2,000 characters saves; an empty or longer note shows its message and keeps the input | "K10 saves a note and checks its length" |
| 4 | "Add a photo" opens K11 for the item; "Measure" opens K12 | "K10 opens photos and measuring from an item" |
| 5 | Offline, finished, empty, error and access-changed states show their copy | "K10 shows its states" |
| 6 | TalkBack reads each item's checked state and the progress | "K10 labels items for TalkBack" |
| 7 | At 200 % font scale on a 360 × 640 phone nothing is cut off and targets stay 48 dp | "K10 fits a compact phone at 200 % text" |

**When V2 is planned:**

- **K10-Q1 (user) · The items.** No source lists them, and no screen edits them. Options: (a) CellScribe ships one checklist per visit kind, written with the client's senior engineer, as the action library (J13) is; (b) a workspace admin edits them on a new settings page, which adds a screen. Recommendation: (a). The items above are placeholders.
- **K10-Q2 (user) · Which visits.** The inventory says site and complaint visits. Options: an issue visit takes the site checklist and a change validation takes none, or each kind gets its own. Recommendation: the first.
- **K10-Q3 (user) · Unticking.** Allowed until the visit is finished, as proposed, or never. Recommendation: allowed until finished.
- **K10-Q4 (architect) · Storage and rights.** No table holds checklists or ticks; notes may sit in `field.photo` ("photos and notes") or their own table. Ticks as append-only events, as measurements are [DID · Offline and sync]. 07b has no capability for K10 to K12: extend `field_sessions.record` or add one.
- **K10-Q5 (user) · Where the checklist shows on the web.** "The visit report attaches to the ticket automatically" [PLAN · What it does], but no web screen shows a checklist or a visit report. Set with the V2 inventory.
- **K10-Q6 (user) · iOS.** The V2 iPhone app runs checklists [DID · iOS]; K10 is the same there.

**Settled in the group review (main thread, 20 Nov 2026):**

- Site 0388's complaint is at Canal Street, not Harbour Road.

**For a later step:**

- **K10-Q7 · Contract.** How the checklist downloads with the visit, and the tick and note uploads, with FA-12's sync protocol.
