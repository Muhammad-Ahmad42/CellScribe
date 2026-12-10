# K2 · Today

Step 1C, group K · 20 Nov 2026. Field app (React Native with Expo), built in Phase 7 [MP 10]. The plan is [06c](../06c-field-app.md); this spec follows its section 9. Source tags as in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | K2 · Today |
| Route | `/(app)/(tabs)/today`, the home tab, behind the device-token guard [06c §4]. A notification opens K3 instead, through `cellscribe-field://visits/{visitId}` (inferred; the scheme waits for P93's domain) |
| Release | V1, flag `field` [06b · Flags; 06c §4]. No part of K2 is later. The iOS app (V2) uses the same screen |
| Label | confirmed: "Assigned visits in order, with time, site and reason; the sync state" and "Open a visit" [INV · K2]; "Today's and upcoming visits" with "Open a visit" [DID · Field app UX, Screen map]. The first download is confirmed by 06c §5.2 step 5; the access-changed banner by 06c §5.2 step 9. "Open next visit", the notifications banner and the stale limit are **proposed** |
| Can see it | The field engineer who enrolled this phone. Only a field engineer can enrol (`devices.enroll`, FE [07b · 4]), so no other role reaches K2. They see visits assigned to them only (`visits.read` [07b · 4]) |
| Can act on it | Open a visit, Open next visit: `visits.read`. Pull to refresh, "Check for visits", "Try again": the phone's owner; they run the sync. "Check again": the phone's owner. "Turn on notifications": the phone's owner, through the system dialog |

## 2. Reference

No board exists for the phone, and the DID's wireframe does not draw this screen [06c §9]. K2 follows **List and queue · E7 Approvals** [patterns]: one column of item rows with a meta line and a state pill, a status strip above them, adapted to the phone kit [06c §3]. Look: Daylight by default, solid surfaces, no glass (P91) [06c §8].

## 3. Purpose, entry points and exits

Show the field engineer today's assigned visits in the order they are due, and whether the phone is in step with CellScribe, so they can open the next visit with one thumb, with or without signal [INV · K2; DID · Built for the field].

- **Entry points.** The app opening with an enrolled phone [06c §4 "The guard"]; K1 after enrolment, which hands over to the first download [06c §5.2 step 5]; the Today tab; K3's back button; K3 after "Finish visit".
- **Exits.** K3 for a visit (row or "Open next visit"); K8 through the sync strip or the Sync tab; K9 through the Settings tab; K1 when the phone is revoked (401 `device-revoked`, the app wipes its data first) [06c §5.2 step 8].
- **What the phone holds.** Visits, plans and cells come from the local store; K2 never waits for the network to show them [06c §6; DID · Offline and sync].

## 4. Layout

Values in dp from the theme's spacing (4, 8, 12, 16, 24, 32, 48) and type sizes (12 to 32); 16 body text [DID · Design system; 06c §8]. Top to bottom:

1. **Safe area** at the top, then the **header** (`PageHeader`, phone form), padding 16 at the sides, 16 above, 8 below: `h1` "Today" at 24/32, weight 600; one Mist line at 14/20: "{weekday} {day} {month} · {workspace}".
2. **Sync strip** (`SyncStatus`, compact), full width under the header, sticky while the list scrolls (proposed): padding 12 × 16, at least 48 high, a 20 status icon, one line of text, a chevron at the end. The whole strip is one target that opens K8.
3. **Banner slot**, padding 16 at the sides, stack with gap 8: the access-changed, stale and notifications banners, in that order, only when they apply.
4. **Body**, a `FlatList` with pull to refresh:
   - Section line at 14/20 Mist: "{count} visits · times in {zone}".
   - **Visit rows** (`ListRow`), padding 12 × 16, gap 12, at least 48 high and growing with two lines; a hairline between rows. Start: the due time at 20/28, weight 600, tabular, in a column sized to "00:00" at the current font scale (computed, no new value). Middle: the site at 16/24, weight 600; under it the reason at 14/20 with its 16 icon. End: a small Pill when the visit is in progress or done, then a 20 chevron.
   - The first download replaces the rows with its card (section 8).
5. **Action bar** (`ActionBar`, proposed in K4), above the tab bar: padding 12 × 16, one primary Button, large (48), full width: "Open next visit". Hidden when every visit is done or none is on the phone.
6. **Tab bar** (`BottomBar`, phone form), 64 high plus the bottom safe area: Today (current), Sync with its count, Settings [06c §4 "Tabs"].

## 5. Components

- **Phone kit** [06c §3]: `PageHeader` (phone form), `ListRow`, `Pill` (sm: neutral, success; status pills critical, warning, success, neutral), `Banner` (info, warning, critical; compact), `Button` (primary lg, block; secondary sm; tertiary), `EmptyState`, `ErrorState`, `LoadingState` with `Skeleton`, `Timeline` (the first-download steps, as E5 shows real steps [06 §6.5]), `Toast`, `BottomBar`. The kit mirrors the web's names and variants [06c §3].
- **Platform:** `FlatList` with `RefreshControl` in the theme's colours; no kit component.
- **Proposed, for approval with group K:**
  - **`SyncStatus`** (`apps/field/components/`, since K2, K3 and K8 use it [P39]). Purpose: the phone's sync state in one line or one card. Variants: `compact` (K2's strip) and `card` (K8's summary). States, each an icon and a word [MP 6.11]: synced (success, `circle-check`), waiting (neutral, `clock`), waiting for Wi-Fi (neutral, `wifi`), syncing (neutral, `refresh-cw`), offline (warning, `cloud-off`), failed (critical, `circle-x`), stopped (critical, `ban`); icons are proposed choices. Extends the Pill and Banner boards.
  - **`ActionBar`**, as proposed in K4 §5: one primary and at most one secondary Button, stacking when they don't fit. K2 and K8 add one variant: a Mist hint line under the buttons, for a reason or a limit (proposed). It sits above the tab bar on a tab screen.
  - **`BottomBar` count**: a count on a tab item, as the Rail's `cs-nav-count` [components · Layout], for the Sync tab [06c §4]; critical when any item failed (proposed). Extends the Navigation board.
- **Code home.** Route `app/(app)/(tabs)/today.tsx` only composes. Feature `features/visits`: `components/today-screen.tsx`, `visit-row.tsx`, `first-download-card.tsx`, `next-visit-bar.tsx`, `notifications-banner.tsx`; `hooks/use-today-visits.ts`, `use-next-visit.ts`, `use-first-download.ts`; `services/visits-service.mock.ts` and `.http.ts`; `repositories/visits-repository.ts`; `store/visits-store.ts`; `schemas/visit.ts`. The sync summary comes from `lib/sync` (`useSyncSummary`), since K2, K3, K8 and the tab bar share it (K8-Q1). Copy in the `visits` messages.

## 6. Data

Data path while the app is built: fixtures → mock service → local repository → Zustand store → component; once the API exists, FastAPI → Axios → service → local repository → store → component [06c §6]. K2 reads only the local repository; the sync engine writes it.

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Visits | array of visit, assigned to me | visits | rows by `due_at`, earliest first; the section line "{count} visits" | `GET /v1/workspaces/{workspaceId}/visits?assigned_to=me&since={cursor}` (path [DID · Endpoints, `GET /visits`]; prefix, query and cursor **inferred**, FA-12), stored by `visits-repository` | `features/visits/mocks/visits.fixtures.ts` · `visitsFixtures.today` |
| `id` | UUID | — | not shown; K3's route parameter | → `data[].id` | fixed UUIDs (proposed) |
| `site` | `{ id, code, label }` | — | "Site 0412" | → `data[].site` (**inferred**: a visit is "a trip to cells or a site" [DID · Table catalogue]) | "Site 0412", "Site 0388", "Site 0174" |
| `due_at` | RFC 3339, UTC | — | "09:30", 24-hour, tabular, in the workspace zone, named in the section line | → `data[].due_at` (**inferred**: "with time" [INV · K2]) | 06:30Z, 08:00Z, 11:00Z → 09:30, 11:00, 14:00 Asia/Riyadh |
| `kind`, `reason` | enum `issue`, `complaint`, `change`, `site`; string | — | the reason with the kind's icon: `activity`, `message-square` (F8's), `git-compare`, `map-pin` (proposed icons) | → `data[].kind` (**proposed**, as K13 §6), `data[].reason` (**inferred** [INV · K2]); the links behind them are K3-Q6 | "Open issue on NR_0412_2"; "Complaint · Canal Street"; "Change validation" |
| `state` | enum `assigned`, `in_progress`, `done`, as K13's for the phone's own visits; a removed visit arrives as a tombstone | — | no pill for assigned; neutral Pill `circle-play` "In progress"; success Pill `circle-check` "Done" | → `data[].state` (**proposed**, K13-Q3; no source lists the values) | all `assigned` at 08:40 |
| Details on the phone | boolean per visit: plan, cells and points stored | — | Mist "Details not on this phone yet" under the reason | local repository (**inferred**) | `visitsFixtures.partial` (**proposed**: visit 3's plan missing) |
| Download state | `{ cursor, last_download_at, steps[] }`; step `visits`, `plans`, `cells`, each `waiting`, `done`, `failed` | — | the first-download card; the stale banner | the sync log on the phone [06c §6] | `visitsFixtures.notYetDownloaded` (no cursor); `.stale` (last download 17 Nov 2026 · 16:05, proposed); `.empty` (downloaded, no visit today) |
| Sync summary | `{ state, last_synced_at, waiting_count, failed_count, wifi_only, connection }` | items | the strip (section 8); the tab count | `lib/sync` store, local only (K8-Q1) | `apps/field/lib/sync/mocks/sync.fixtures.ts` · `syncFixtures.waiting` (default), `.uploading`, `.failed`, `.allSynced`, `.lowStorage` |
| Person, workspace, zone, flags, capabilities | display names; IANA zone; strings | — | the header line; the zone in the section line | `GET /v1/devices/me` (**inferred** [06c §5.4]), kept on the phone | `lib/session/mocks/device-session.fixtures.ts` · `deviceSessionFixtures.enrolled`: Hamza Qureshi, field engineer, "North region", Asia/Riyadh, "Pixel 8" |
| Clock | instant | — | "today" is cut in the workspace zone, not the phone's (inferred [06c §6 "Time"]) | — | `apps/field/lib/mock/clock.fixtures.ts` · `clockFixtures.referenceMorning`: 18 Nov 2026 · 08:40 Asia/Riyadh (path proposed, as the web's); `.afternoon` (18 Nov 2026 · 15:00) and `.afterWindow` (21 Nov 2026 · 08:40) serve validation scenarios (K7) |
| Notifications permission | `granted`, `denied`, `undetermined` | — | the notifications banner | `expo-notifications` (inferred [06c §2]) | the scenario menu |
| Errors | `AppError`, as the web's [06 §6.2] | seconds | section 8 | problem+json | `apps/field/lib/mock/problem.fixtures.ts` · `problemFixtures.timeout`, `.serverError` (503), `.forbidden` (403), `.notFound` (404), `.rateLimited` (429), `.deviceRevoked` (401 `device-revoked`), `.batchRefused` (K8); names **proposed**, mirroring the web's. K1 adds its own (K1 §6) |

`visitsFixtures.today`, in due order (the details are in K3 §6):
1. Site 0412, due 09:30, issue, "Open issue on NR_0412_2"; cells NR_0412_1 to NR_0412_3.
2. Site 0388, due 11:00, complaint, "Complaint · Canal Street" (F8's Canal Street; F8 serves Harbour Road from Site 0412's cells).
3. Site 0174, due 14:00, change, "Change validation", linked to D10's change (CR-2291, "X2 link repaired on ring R-12").

**Scenarios** [06c §9]: default (`.today` with `syncFixtures.waiting`); empty (`.empty`); first download (`.notYetDownloaded`, steps paced by the slow scenario); offline; slow network; stale (`.stale`); access changed (`problemFixtures.forbidden` on the next call); revoked (`.deviceRevoked`); error (the first download fails with `.serverError`).

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Open a visit | Tap a row | Pushes K3 at `/(app)/visits/{visitId}`; works offline [DID · Screen map] | `visits.read` | none | K3 opens; focus on its title | A visit removed meanwhile opens K3's removed state |
| Open next visit | Primary "Open next visit" in the action bar | Opens K3 for the first visit by `due_at` that is not done (**proposed**, K2-Q4) | `visits.read` | none | K3 opens | — |
| Pull to refresh | Pull the list down | `lib/sync` runs one sync: waiting items upload unless Wi-Fi only holds them, then visits changed since the cursor download; the list re-reads the repository [06c §6] | the device token | none | The indicator ends; the strip shows "Synced {time}"; with new visits the live region says "{count} new visits" | Offline: the indicator ends at once and the toast says "No connection. Showing the visits on this phone." Failure: toast "Couldn't check for new visits. {cause} The visits on this phone are shown." 429: toast with the wait |
| Check for visits | Secondary small "Check for visits" in the empty state; also the list's custom accessibility action "Check for new visits" | The same sync as pull to refresh | the device token | none | As above | As above |
| Open the sync queue | Tap the sync strip | Switches to the Sync tab (K8) | none | none | K8 shows | — |
| Try again | "Try again" in the first-download error or offline state | Runs the first download again | the device token | none | The steps restart | The error state again, with its cause |
| Check again | Tertiary "Check again" in the access-changed banner | `GET /v1/devices/me` | the device token | none | Banner leaves; syncing resumes; toast "Syncing again" | Banner stays; the live region says "Still no access" |
| Turn on notifications | Secondary small "Turn on notifications" in the banner | The system dialog [DID · Permissions: asked when the first visit is assigned] | the phone's owner | the system dialog | Banner leaves | Denied: banner leaves; reminders stay inside the app [DID · Permissions] |
| Not now | Tertiary "Not now" in the banner | Hides the banner; K2 does not ask again; K9 offers it (proposed) | — | none | Banner leaves | — |

A disabled action stays focusable and states its reason under it [06 §8, adapted].

## 8. States

| State | When | Exact copy |
| --- | --- | --- |
| Default | visits on the phone (`.today`) | Header "Today"; line "Wednesday 18 Nov · North region". Section line "3 visits · times in Asia/Riyadh". Rows: "09:30" · "Site 0412" · "Open issue on NR_0412_2"; "11:00" · "Site 0388" · "Complaint · Canal Street"; "14:00" · "Site 0174" · "Change validation". Action bar "Open next visit" |
| Sync strip | always, from the sync summary | Synced: "Synced {time}". Waiting: "Synced {time} · {count, plural, one {# item waiting} other {# items waiting}}". Waiting for Wi-Fi: "Synced {time} · {count} waiting for Wi-Fi" (default: "Synced 08:12 · 1 waiting for Wi-Fi"). Syncing: "Syncing · {count} waiting". Offline: "Offline · {count} waiting · last synced {time}". Failed: "{count, plural, one {# item couldn't upload} other {# items couldn't upload}}". Stopped: "Syncing stopped". A time on another day reads "{day} {month} · {time}" |
| Visit states | per row | "In progress"; "Done". A done visit with items still waiting adds Mist "Waiting to sync" |
| Loading | the local read is slow | Three skeleton rows in the row layout; `accessibilityState={{ busy: true }}` on the list |
| First download | enrolled, no cursor (`.notYetDownloaded`) | Card title "Getting your visits"; Timeline steps "Visits", "Test plans", "Cells and neighbours", each waiting, done (check) or failed; line "Keep the app open until this finishes." Ends with the list and the toast "Visits ready · {count} today" |
| First download, offline | no cursor and no connection | EmptyState, `cloud-off`: "No visits on this phone yet" · "They download the first time the phone is online. Connect to mobile data or Wi-Fi." · secondary small "Try again" |
| First download, failed | a step fails | ErrorState: "Couldn't get your visits" · "{cause} Nothing was lost." · "Try again" · Mist "Reference {traceId}" [DID · States "the trace ID for support"] |
| Empty | downloaded, no visit today (`.empty`) | EmptyState, `calendar`: "No visits today" · "Visits assigned to you show here. Pull down, or check now." · secondary small "Check for visits". The strip stays |
| Partial data | a visit's details are missing (`.partial`) | Under its reason, Mist: online "Details still downloading"; offline "Details not on this phone yet" |
| Offline | no connection | The strip's offline line; nothing else changes. Every row opens [INV · States "Offline"; DID · Screen map "Offline: Yes"] |
| Stale | the last download is more than 12 hours old (**proposed**, K2-Q3) | Warning Banner: "**Visits last updated {day} {month} · {time}.** Changes made since then aren't on this phone. Connect to the internet to update them." (`.stale`: "17 Nov · 16:05") |
| Access changed | a 403 on a device call; also a 404 on `/v1/devices/me` or with `field` off (06c §5.2 step 9; K2-Q6) | Critical Banner: "**Syncing stopped.** Your access to {workspace} changed. Your visits and results stay on this phone. Ask your admin to check your role." · tertiary "Check again". The strip reads "Syncing stopped"; rows still open |
| Revoked | 401 `device-revoked` | No K2 state: the app wipes the phone and opens K1 with "This phone was removed from {workspace}." [06c §5.2 step 8] |
| Notifications | the first download brought a visit and the permission is undetermined | Info Banner: "**Hear about new visits.** CellScribe can tell you when a visit is assigned to you." · "Turn on notifications" · "Not now" |
| Error on refresh | a sync fails with visits on the phone | The toast in section 7; the strip reads "Couldn't sync · next try in about {minutes} min". The backoff is 30 s, 2 min, 10 min, 30 min, then hourly, with 20 % jitter (FA-12) |
| Rate limited | 429 | Toast "Too many requests. Try again in {seconds} seconds." |
| Success | after K3's "Finish visit" | Toast "Visit finished · {site}"; the row shows "Done" (K3 §7) |

No permission (page) cannot occur: only a field engineer holds a device token. Not enough data, waiting for approval and validation do not apply: K2 shows no verdict, approval or form.

## 9. Overlays and emails

- No overlay opens from K2. The web's O IDs do not apply to the phone; the system notifications dialog is the platform's.
- **Notifications** on the phone: a visit assigned [DID · Permissions]; its content and the push service are K13's and the contract's (later step).
- **M10 Service alert** goes to the field engineer when this phone is silent for three days [INV · M10; ARCH · Operations]; K8 states it. K2 triggers no email.

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Compact, 360 × 640 | As in section 4. The header line truncates the workspace name with an ellipsis, never the date. About four rows show above the action bar |
| Standard, 412 × 915 | As in section 4; about eight rows show |
| Large, 600 and wider | One column, at most 560 wide, centred; the strip, banners, rows and action bar keep that width; the tab bar spans the screen [06c §9] |
| Landscape | One column; the header and the strip scroll away with the list, so rows keep the height; the action bar and the tab bar stay |
| Font scale to 200 % | Rows grow; the time column grows with the scale; the site and reason wrap to two lines each, never truncating a time; the strip wraps to two lines; tab labels may hide behind their icons, which keep their accessible names |

## 11. Motion

- Pull to refresh: the platform's indicator. While syncing, the strip's `refresh-cw` icon turns once a second; with reduce motion, it stays still and the word "Syncing" carries the state.
- The first-download steps tick as each step ends, with a fade over the theme's short duration; no fake progress [06 §6.5].
- Banners and toasts enter with a short slide and fade; with reduce motion, fade only [06c §8].
- K3 opens with the native stack push; with reduce motion, a fade.

## 12. Accessibility

- `h1` "Today" (`accessibilityRole="header"`). The date line names the zone in its accessible name: "Wednesday 18 November, North region. Times in Asia/Riyadh."
- Each row is one `button`: "09:30, Site 0412, Open issue on NR_0412_2. Opens the visit." with the state when present ("In progress"). The chevron is hidden from TalkBack.
- The strip is a `button` named by its line plus "Opens the sync queue". It is a polite live region (`accessibilityLiveRegion="polite"`) that announces a change of state, not every count.
- Pull to refresh has two equivalents: the list's custom action "Check for new visits" and the empty state's button.
- Focus order: header, strip, banners and their buttons, the rows, the action bar, the tab bar. After K3's back, focus returns to the row that opened it.
- Targets at least 48 with 8 between them [06c §8]. Status is always an icon and a word.
- Contrast: AA in both themes, checked in Daylight at full brightness for sunlight; Mist lines keep AA on the solid ground [MP 6.11].

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (jest-expo and Testing Library, unless marked Maestro) |
| --- | --- | --- |
| 1 | The three visits show in due order, each with time, site and reason; the zone is named | "K2 lists today's visits in due order with time, site and reason" |
| 2 | The strip shows the last sync time and the count waiting for each sync fixture | "K2 shows the sync state from each sync fixture" |
| 3 | A row opens K3 with no connection | Maestro: "K2 opens a visit offline" |
| 4 | "Open next visit" opens the first visit not done, and hides when all are done | "K2 opens the next visit not done" |
| 5 | Pull to refresh runs one sync; offline, it ends at once with its toast and the list is unchanged | "K2 refreshes, or says it is offline" |
| 6 | The first download shows real steps and ends with the list; offline and failed show their copy and "Try again" | "K2 shows the first download and its failures" |
| 7 | Empty, stale and partial show their copy; stale starts after 12 hours | "K2 shows empty, stale and partial visits" |
| 8 | A 403 shows the access-changed banner, keeps every visit, and "Check again" clears it on a 200 | "K2 stops syncing when access changes" |
| 9 | A 401 `device-revoked` wipes the phone and opens K1 | Maestro: "K2 wipes a revoked phone" |
| 10 | The Sync tab shows the count waiting, critical when an item failed | "K2 shows the sync count on the tab" |
| 11 | "Today" follows the workspace zone when the phone is in another zone | "K2 cuts today in the workspace zone" |
| 12 | Every target is at least 48; rows read as one button with time, site and reason; at 200 % no time is cut | "K2 meets its accessibility checks" |

**Before the V1 build:**
- **K2-Q1 (user) · Upcoming visits and their order.** The inventory lists "assigned visits in order" on a screen named Today [INV · K2]; the DID shows "today's and upcoming visits, nearest first" [DID · Screen map]. Options: (a) today's visits only, by due time; (b) today's by due time, then a "Later" section by day for visits already on the phone; (c) nearest first by distance. Recommendation: (b). Visits download when assigned, so the next days are on the phone anyway. Distance needs location before any session, while the DID asks for it only when the first session starts [DID · Permissions].
- **K2-Q2 (user) · An ad-hoc test.** The DID's screen map offers "start an ad-hoc test"; the inventory does not. Options: (a) leave it out of V1: every session belongs to a visit [DID · Table catalogue, `field.session`], and only engineers plan visits (`visits.plan` [07b · 4]); (b) "Start a test here" makes a visit on the phone that syncs later, which needs a capability and a visit origin no source defines. Recommendation: (a); the inventory wins [02 · N9].
- **K2-Q3 (user) · When visits count as stale.** Options: (a) the last download is more than 12 hours old; (b) it happened before today in the workspace zone; (c) 26 hours, as the web's data. Recommendation: (a): a morning without signal still warns before the day's work.
- **K2-Q4 (user) · "Open next visit"** in the action bar, so the primary action sits within thumb reach [DID · Built for the field]. Options: accept, or rows only. Recommendation: accept.
- **K2-Q5 (user) · Asking for notifications.** Options: (a) an in-app banner, then the system dialog; (b) the system dialog alone when the first visit arrives. Recommendation: (a), so the request has a reason beside it.
- **K2-Q6 (architect) · What "access changed" is, still open in part.** 06c §5.2 step 9 reads any 403 or 404 on a device call as a role change, but a visit reassigned or removed also answers 404. Recommendation: a 403, a 404 on `/v1/devices/me`, or a named problem type means access changed; a removed visit arrives as a tombstone in the download. ADR 0010 settles FA-10 and FA-12 (below) but not this.
- The home of the sync state is K8-Q1.

**Settled by ADR 0010 (20 Nov 2026):**
- **FA-10 · ADR 0010:** deactivation revokes the person's phones in the organisation, and an ended membership those in the workspace, in the same transaction, so the phone gets 401 `device-revoked` and wipes; a role change does not revoke.
- **FA-11 · ADR 0010:** background sync is best effort through Expo's background task module: network required, at most every 15 minutes, uploads only.
- **FA-12 · ADR 0010:** opaque server cursors for the visits read; the backoff shown in the strip is 30 s, 2 min, 10 min, 30 min, then hourly, with 20 % jitter. K13-Q8: a reassigned visit leaves the phone at the next sync.

**Settled in the group review (main thread, 20 Nov 2026):**
- Site 0388's complaint is at Canal Street, not Harbour Road.
- The sync fixtures live at `apps/field/lib/sync/mocks/sync.fixtures.ts`.
- The clocks `referenceMorning`, `afternoon` and `afterWindow` live in `apps/field/lib/mock/clock.fixtures.ts`; the problem fixtures in `apps/field/lib/mock/problem.fixtures.ts`.

**For a later step:**
- Contract (step 2.5): the visits read, its workspace prefix for a device token, the `since` cursor and tombstones, the visit states, the reason shape, and the problem types `device-revoked` and access changed.
- Phase 7: the scenario menu entries above; Maestro on an emulator (proposed [06c §2]); the push service for visit notifications, including installs without internet access (FA-13's question, for notifications).
