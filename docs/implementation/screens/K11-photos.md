# K11 · Photos

Step 1C · 20 Nov 2026. A phone screen of the field app, written in the form of 06c §9. Sources in brackets use the tags of 06, line 5. **Inferred**, **proposed** and **decision** mean what they mean in 02; "confirmed" marks what a source names. The V2 sources say little: this spec keeps to what they say and puts every other question in section 13.

## 1. Identity

| | |
| --- | --- |
| ID and name | K11 · Photos [INV · K11] |
| Route | `/(app)/visits/[visitId]/photos`, expo-router, behind the device-token guard [06c §4]. Query `?item=` ties new photos to a checklist item (**inferred**) |
| Release | V2, flag `field_kit` [06b · Flags; 02 · N9; INV · correction 4]. With the flag off, K3 shows no photos row and the route is not rendered [06c §4] |
| Label | confirmed [INV · K11; DID · Offline and sync, "Photos upload in chunks and resume after a dropped connection"; DID · Endpoints, `POST /visits/{id}/photos`, "resumable photo uploads"; DID · Permissions, Camera; 04b `field.photo`]. What "attach" means, the image size, retakes after sync and the upload protocol are **proposed** or open |
| Can see it | The field engineer the visit is assigned to, on their enrolled phone [07b · 4, `visits.read`; 06c §5] |
| Can act on it | Take, retake, attach: the same person. 07b has no capability for K10 to K12 (K10-Q4) |

## 2. Reference

No board draws it [06c §9]. The tiles follow the DID's results wireframe, a row of square photo tiles above "Syncs when back online" [DID · Wireframe, `docs/sources/markdown/media/database-and-interface-design/image4.png`]; the grid and the detail sheet follow the web's "List and queue" pattern adapted to the phone kit [patterns · E7], and the upload states follow K8's sync queue.

## 3. Purpose, entry points and exits

Take photos of the site and of what the checklist asks for, tie each to the visit or to a checklist item, and let them upload in pieces whenever there is signal [INV · K11; PLAN · What it does, Investigate: "adds photos"].

- **Time and place.** Each photo is stored "with time and place" [DID · Table catalogue, `field.photo`]: the app records both from the phone when the photo is taken.
- **Upload.** Each photo gets a UUIDv7 and uploads in chunks that resume after a dropped connection [DID · Offline and sync]. Photos not yet synced are never removed from the phone [06c §6].
- **Entry points.** K3's "Photos" row; an item's "Add a photo" in K10, with `?item=`.
- **Exits.** Back to the opener; a failed upload's "Open the sync queue" opens K8.

## 4. Layout

In dp from the theme [06c §8]; Daylight by default (P91).

1. **Safe area, then the header**, 56 high: back button (48 × 48), title "Photos", Mist line "{site} · {n} photos". With `?item=`, the line is the item's text.
2. **Banner slot**, padding 16: offline, camera off, short of space.
3. **Scrolling body**, padding 16: one section per checklist item with photos, then "For the visit"; each a heading and a grid of `PhotoTile`s, three to a row with 8 between them on phones, sized from the width.
4. **Bottom action bar**, 64 high plus the bottom safe area, padding 8 × 16: primary large "Take a photo" at full width (with `?item=`, "Take a photo for this item").
5. **Photo sheet** (on demand): the photo at the sheet's width, the time and place lines, the item it belongs to, its upload state, then "Retake" (secondary), "Attach to an item" (secondary) and "Close".

## 5. Components

- **Phone kit** [06c §3]: Button (primary, secondary; large), Pill, Banner, Sheet, EmptyState, ListRow, and the web kit's Select and Progress, mirrored by name.
- **Proposed: `PhotoTile`** (phone kit):
  - Purpose: one photo as a square thumbnail that shows its upload state.
  - Form: the image at 1:1 with the card radius; a solid strip at the foot holding the state's Pill (icon and word), so a pill never sits on the image; at least 48 × 48 dp.
  - Variants: `saved`, `uploading` (with a Progress bar), `waiting-for-wifi`, `synced`, `failed`.
  - Extends the DID wireframe's tiles and the Cards board's card. It joins the phone kit's gallery when V2 is built.
- **Code home.** `PhotoTile` in the phone kit, `apps/field/components/photo-tile.tsx`. Feature `apps/field/features/field-kit/`: `components/photos-screen.tsx`, `photo-grid.tsx`, `photo-sheet.tsx`; `repositories/photos-repository.ts`; `services/photos-service.ts` (`.mock.ts`, `.http.ts`) for the chunked upload; `store/photos-store.ts`; `hooks/use-photos.ts`, `use-take-photo.ts`.

## 6. Data

Photos are files in the app's private storage, with a row each in the local store; the outbox uploads them [06c §6]. Fixtures in `apps/field/features/field-kit/mocks/photos.fixtures.ts`, on K13's shared visits; images are small local placeholders.

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Visit header | `{ id, site_code, reason }`; checklist items `{ id, text }[]` | — | "Site 0412 · 5 photos" | the visit download, `GET /visits` [DID · Endpoints] | `photosSite0412` |
| Photo | `{ id (UUIDv7), visit_id, item_id or null, taken_at, lat, lon, accuracy_m, width, height, bytes, sha256 }` | px, bytes, m | "Taken 18 Nov 2026 · 09:58 {zone}"; "24.7136, 46.6753 · ±8 m"; "2.1 MB" | local; uploaded to `POST /visits/{visitId}/photos` [DID · Endpoints] (chunks **inferred**, K11-Q6) | `photosSite0412`: five photos, three on "Photos of each sector taken", two for the visit |
| Upload | `{ state, sent_bytes, total_bytes, attempts, failure }`; `state` `saved`, `uploading`, `waiting_for_wifi`, `synced`, `failed` | % | "Saved on the phone"; "Uploading · 40%"; "Waiting for Wi-Fi"; "Synced"; "Upload failed" | local outbox [06c §6]; "Upload on Wi-Fi only" is a K9 setting [DID · Screen map] | `photoUploading` (40 %); `photoWaitingForWifi`; `photoFailed` |
| Replaced | `replaces_id` or null | — | "Retaken {time}" in the sheet | local, then the upload (**proposed**, K11-Q3) | `photoRetaken` |
| Space | bytes left on the phone, as a number | MB | the short-of-space banner below 200 MB (**proposed** value) | `expo-file-system` (to check when V2 is planned) | `storageLow` |
| Zone | IANA zone | — | named in the time line | `GET /v1/devices/me` [06c §5.4] | "Asia/Riyadh" |

**Proposed image rules** (K11-Q4): JPEG, longest side 2,048 px, quality 0.8; metadata stripped from the file, with the time and place kept as fields.

Scenarios [06c §9]: default `photosSite0412`; `photosEmpty`; `photoUploading`; `photoFailed`; `storageLow`; camera refused; offline; slow network; access changed; revoked.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Take a photo (the inventory's) | Primary "Take a photo" | Asks for the camera the first time [DID · Permissions]; opens the camera; the photo is saved with its time and place, tied to `?item=` or the visit, and queued | the assigned engineer | none | The new tile appears first in its section; toast "Photo saved on the phone" | Camera refused: the camera banner; no location fix: the photo is kept with "No location fix" |
| Retake (the inventory's) | "Retake" in the photo sheet | Opens the camera; the new photo takes the old one's place. Not yet synced: the old file is deleted. Synced: both are kept and the old one is marked replaced (**proposed**, K11-Q3) | the assigned engineer | none | Toast "Photo retaken" | As above |
| Attach (the inventory's) | "Attach to an item" in the sheet | A Select of the checklist's items and "The visit"; the choice is saved and queued (**proposed** meaning, K11-Q1) | the assigned engineer | none | Toast "Attached to {item}" | "Couldn't save that. Try again." |
| Open a photo | A tile | Opens the photo sheet | the assigned engineer | none | The sheet opens | — |
| Retry an upload | "Open the sync queue" on a failed tile's sheet | Opens K8, where "Retry" lives [INV · K8] | the assigned engineer | none | K8 opens | — |
| Open the phone's settings | "Open settings" in the camera banner | Opens the system settings for the app | the assigned engineer | none | — | — |

No action deletes a photo (K11-Q2).

## 8. States

| State | When | Exact copy |
| --- | --- | --- |
| Default | photos read | Title "Photos"; line "{site} · {n} photos". Section headings "{item}" and "For the visit". Tile pills "Saved on the phone", "Uploading · {percent}%", "Waiting for Wi-Fi", "Synced" (success), "Upload failed" (critical). Bottom bar "Take a photo". Sheet lines "Taken {day} · {time} {zone}", "{lat}, {lon} · ±{m} m", "For {item}" or "For the visit"; buttons "Retake", "Attach to an item", "Close" |
| Empty | no photo yet | EmptyState: "No photos yet" · "Take photos of the site and of anything the checklist asks for." With `?item=`: "No photos for this item yet" · "Take one, and it's tied to this item." |
| Offline | no network | Banner (info): "**Offline.** Photos are saved on this phone and upload when it's back online. Uploads pick up where they stopped." |
| Camera off | the camera permission refused [DID · Permissions] | Banner (warning): "**Camera access is off.** Photos are skipped, and notes still work. Turn it on in the phone's settings." · "Open settings". "Take a photo" is disabled with that reason |
| Short of space | under the proposed limit | Banner (warning): "**This phone is short of space.** Photos that haven't synced are kept. Sync them to make room." · "Open the sync queue" |
| Upload failed | `photoFailed` | The tile's critical pill; the sheet: "This photo didn't upload. It's still on the phone." · "Open the sync queue" |
| No location | no fix when taken | Sheet line "No location fix" in place of the coordinates |
| Loading | the local read is slow | Six tiles in skeleton |
| Error | the local store or file can't be read | EmptyState with the critical icon: "Couldn't open the photos" · "Nothing was lost. Close the app and open it again." · "Try again"; a missing file shows its tile as "Photo file missing" |
| Access changed | 403 or 404 at the last sync [06c §5.2, step 9] | Banner (warning): "**Your access changed.** Photos stay on this phone, but they can't upload. Ask your admin." |
| Revoked | 401 `device-revoked` | The app wipes and opens K1 [06c §5.2, step 8] |
| Success | taken, retaken, attached | The toasts of section 7 |

Partial data, Not enough data, Stale, Validation and Waiting for approval do not apply: there is no form and nothing to judge.

## 9. Overlays and emails

The photo Sheet and the system camera only. No web overlay and no email.

## 10. Responsive behaviour

| Size | Behaviour |
| --- | --- |
| Compact phone, 360 × 640 | Three tiles a row, about 104 dp each |
| Standard phone, 412 × 915 | Three tiles a row, as drawn in section 4 |
| Large screen, 600 and wider | One column, at most 560 wide, centred; four tiles a row |
| Landscape | Five tiles a row; the bottom bar stays |
| Font scale up to 200 % | Two tiles a row, so the pill's word fits on its strip; the sheet's lines wrap; buttons grow with their labels |

## 11. Motion

- A new tile appears without motion; an upload's progress bar moves with each chunk; with reduce motion, it changes in steps of 10 %.
- The sheet slides up over the panel duration; with reduce motion, it fades.

## 12. Accessibility

- TalkBack: each tile is a button named "Photo for {item}, taken {time}, {state}". The grid reads in order, section by section, with each heading as `accessibilityRole="header"`.
- "Take a photo" is the first control after the banners in focus order; the sheet takes focus on open and returns it on close.
- Upload progress is not announced chunk by chunk; "Synced" and "Upload failed" are announced once through a polite live region.
- The image itself has no text to read; the sheet gives its time, place and item in words.
- Targets 48 dp; contrast AA in both themes, with each pill on its solid strip, checked in sunlight on Daylight.

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (jest-expo and Testing Library unless marked Maestro) |
| --- | --- | --- |
| 1 | With `field_kit` off, K3 shows no photos row and the route does not render | "K11 is hidden with the flag off" |
| 2 | Taking a photo offline saves it with its time and place, tied to `?item=` or the visit, and queues it | "K11 takes a photo offline" |
| 3 | An upload cut halfway resumes from the last chunk, and a retry never adds the photo twice | Maestro: "K11 resumes a photo upload after the network drops" |
| 4 | Retake replaces an unsynced photo, and keeps a synced one marked replaced | "K11 retakes a photo" |
| 5 | Attach moves a photo between the visit and an item | "K11 attaches a photo to an item" |
| 6 | Camera refused, offline, short of space, failed upload and access changed show their copy | "K11 shows its states" |
| 7 | TalkBack names each tile with its item, time and state | "K11 labels photos for TalkBack" |
| 8 | At 200 % font scale tiles fall to two a row and stay at least 48 dp | "K11 fits a compact phone at 200 % text" |

**When V2 is planned:**

- **K11-Q1 (user) · What "attach" means.** Options: (a) tie a photo already taken to a checklist item or the visit; (b) add a picture from the phone's gallery. Recommendation: (a), with photos only from the app's camera, so their time and place are the phone's own.
- **K11-Q2 (user) · Removing a photo.** The inventory names take, retake and attach only. Options: (a) retake covers a wrong photo; (b) add "Remove" with a confirmation. Recommendation: (a).
- **K11-Q3 (user) · Retaking after sync.** Measurements are append-only [DID · Offline and sync]. Options: (a) keep both and mark the old one replaced; (b) delete the old one on the server. Recommendation: (a).
- **K11-Q4 (user) · Image size and quality.** The rules in section 6 are proposed, and so is the 200 MB space limit.
- **K11-Q5 (user) · People in photos.** CellScribe collects no subscriber identifiers [ARCH · Data protection], but a photo may show people or number plates. Options: (a) a hint in the camera, "Keep people out of the picture"; (b) blur faces on the phone. Recommendation: (a) in V2.
- **K11-Q6 (architect) · The upload.** Chunk size, how a resumed upload learns its offset, the checksum, object keys that start with the workspace ID, and signed URLs [ARCH · Tenant isolation]; with FA-12.
- **K11-Q7 (architect) · Photos at rest.** "Local data is encrypted" [ARCH · Security, Mobile], but SQLCipher covers the database, not files. Options: encrypt each file with a key kept in SecureStore, or rely on Android's encryption of the app's private storage. Recommendation: encrypt each file.
- **K11-Q8 (architect) · The camera library.** 06c §2 names none: `expo-image-picker` (the system camera) or `expo-camera` (CellScribe's own view). Checked against the Expo documentation then; added only with approval.
- **K11-Q9 (user) · Where photos show on the web.** No web screen shows them; set with K10-Q5.

**For a later step:**

- **K11-Q10 · Contract.** `POST /visits/{id}/photos` and its chunk endpoints; the photo's fields; how a replaced photo is marked.
