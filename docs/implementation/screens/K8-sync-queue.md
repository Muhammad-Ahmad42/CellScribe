# K8 · Sync queue

Step 1C, group K · 20 Nov 2026. Field app (React Native with Expo), built in Phase 7 [MP 10]. The plan is [06c](../06c-field-app.md); this spec follows its section 9. Source tags as in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | K8 · Sync queue |
| Route | `/(app)/(tabs)/sync`, the Sync tab, behind the device-token guard [06c §4] |
| Release | V1, flag `field` [06b · Flags; 06c §4]. Photo items arrive in V2 with `field_kit` [INV · K11; DID · Offline and sync "Photos upload in chunks"] |
| Label | confirmed: "results waiting on the phone, upload progress, failed items" with "Retry, sync now" [INV · K8]; "items waiting to upload and the last sync time" with "Retry; upload on Wi-Fi only" [DID · Screen map]; the offline state's home [INV · States "Offline"; 06b · K8]. Sizes per session are the brief's and **inferred**. The storage warning is **proposed** [06c §6]; the silent banner is **proposed** from the silent-device alert [ARCH · Operations; INV · M10] |
| Can see it | The field engineer who enrolled this phone; only a field engineer can enrol (`devices.enroll`, FE [07b · 4]) |
| Can act on it | Sync now, Retry, pull to refresh: the phone's owner; the API accepts the uploads under `field_sessions.record` (FE [07b · 4]). Upload on Wi-Fi only: the phone's owner (a setting of this phone, not of the workspace). Check again: the phone's owner |

## 2. Reference

No board exists for the phone [06c §9]. K8 follows **List and queue · E7 Approvals** [patterns]: a status card, then one row per item with its state pill and its action, failures first. Retry copy follows F4's failed jobs [F4 §7]. The wireframe's "Syncs when back online" pill on Results [DID · Wireframe] is the state K8 explains in full. Look: Daylight by default, solid surfaces, no glass (P91) [06c §8].

## 3. Purpose, entry points and exits

Show what waits on this phone, what is uploading and what failed and why, and let the field engineer send it now, so no result is lost without a word [INV · K8; DID · Offline and sync].

- **Entry points.** The Sync tab and its count [06c §4]; K2's sync strip; K3's access-changed banner; the offline state of any screen, which names K8 as its home [INV · States].
- **Exits.** K6 for a waiting session; K2 and K9 through the tabs; K1 when the phone is revoked (the app wipes its data first, unsynced results included) [06c §5.2 step 8].
- **What it does not do.** K8 shows and starts the sync; the engine in `lib/sync` decides order, batches and retries [06c §6; FA-12].

## 4. Layout

Values in dp from the theme; 16 body text [06c §8, §9]. Top to bottom:

1. **Safe area**, then the **header** (`PageHeader`, phone form), padding 16 at the sides, 16 above, 8 below: `h1` "Sync queue" at 24/32, weight 600; Mist line at 14/20: "{workspace} · times in {zone}".
2. **Summary** (`SyncStatus`, `card` variant, proposed in K2), padding 16, gap 8: the status Pill (icon and word); one line on what waits and its size, tabular; the last sync line in Mist; while uploading, a `Progress` at full width with "{sent} of {total} samples" under it.
3. **Banner slot**, stack with gap 8: access changed, silent phone, low storage, in that order.
4. **Body**, a `ScrollView` with pull to refresh, padding 16, stack with gap 16:
   1. **Couldn't upload** (only when an item failed): `h2` at 16/24, weight 600; one `ListRow` per failed item: the title, the reason at 14/20, the reference in mono 12/16 that wraps, and a secondary Button (48) "Retry" under them.
   2. **Waiting**: `h2`; one `ListRow` per session, at least 48 high: the title at 16/24, weight 600; Mist "{day} · {start} to {end}"; the counts and size at 14/20, tabular; the state Pill at the end. A row that is uploading adds a `Progress` under it. Small items, such as a finished visit, are rows of their own.
   3. **Settings** card: a `Switch` row "Upload on Wi-Fi only" with its help under it.
   4. **Foot**: one Mist line at 14/20 on what the phone keeps.
5. **Action bar** (`ActionBar`, proposed in K4, with K2's hint line), above the tab bar: primary Button, large, full width, "Sync now", with a Mist hint under it when the button cannot do everything.
6. **Tab bar** (`BottomBar`, with the proposed count), Sync current.

## 5. Components

- **Phone kit** [06c §3]: `PageHeader` (phone form), `Card`, `ListRow`, `Pill` (critical, warning, success, neutral), `Progress`, `Switch`, `Banner` (warning, critical; compact), `Button` (primary lg block; secondary; tertiary), `EmptyState`, `LoadingState` with `Skeleton`, `Toast`, `BottomBar`.
- **Proposed in K2:** `SyncStatus` (`card` variant here), the `BottomBar` count, and the hint line on K4's proposed `ActionBar`. No other new component.
- **Platform:** `ScrollView` with `RefreshControl`.
- **Code home.** Route `app/(app)/(tabs)/sync.tsx` only composes. Feature `features/sync`: `components/sync-screen.tsx`, `sync-summary-card.tsx`, `failed-item-row.tsx`, `waiting-session-row.tsx`, `wifi-only-row.tsx`, `sync-banners.tsx`; `hooks/use-sync-queue.ts`, `use-sync-actions.ts`. The engine, the outbox repository and the sync store live in `lib/sync`, since K2, K3, K5 to K7 and the tab bar share them (inferred; K8-Q1). Copy in the `sync` messages.

## 6. Data

Path: fixtures → mock service → local repository (the outbox) → Zustand store → component [06c §6]. K8 reads only the phone; the uploads below are the engine's.

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Waiting sessions | `{ session_id, visit_id, visit_label, plan_name, started_at, ended_at, samples_waiting, results_waiting, bytes_waiting, state }[]`, newest first | samples, results, bytes | title "{visit_label} · {plan_name}"; "17 Nov · 16:35 to 17:07"; "1,240 samples · 8 results · 1.3 MB" | the outbox in `lib/sync`, written by K5 to K7 [06c §6]; the visit's label is stored with the item, so a pruned or removed visit still reads (inferred) | `apps/field/lib/sync/mocks/sync.fixtures.ts` · `syncFixtures.waiting`: one session, "Site 0614 · Standard test", 2026-11-17T13:35Z to 14:07Z, 1,240 samples, 8 results, 1.3 MB (site, times and size proposed) |
| Item state | enum `waiting`, `waiting_for_wifi`, `uploading`, `incomplete`, `failed`; synced items leave the list | — | neutral Pill `clock` "Waiting"; neutral `wifi` "Waiting for Wi-Fi"; neutral `upload` "Uploading"; warning `circle-alert` "Incomplete"; critical `circle-x` "Couldn't upload" (icons proposed) | the outbox | one of each across the fixtures, `syncFixtures.incomplete` (**proposed**: 1,000 of 1,240 samples counted by the server) |
| Server count | `{ expected, received }` for samples and results, per session | samples, results | shown only in the incomplete state | the answer to each upload, with the batch ID and its count; the session's expected count is sent first (FA-12) | `syncFixtures.incomplete` |
| Other items | `{ item_id, kind, visit_label, bytes }`; kind `visit_finish` (V1), `photos` (V2) | bytes | "{visit_label} · visit finished" · "Under 1 KB" | the outbox | `.inProgress` and `.finished` of K3 add a `visit_finish` item (proposed) |
| Progress | `{ samples_sent, samples_total, results_sent, results_total }` | samples, results | "600 of 1,240 samples"; then "2 of 8 results" | the answers to the uploads below | `syncFixtures.uploading`: 600 of 1,240 samples, 0 of 8 results (batches of 200, proposed; FA-12) |
| Failed items | `{ item_id, session_id, visit_label, kind, range { from, to }, status, title, detail, trace_id, failed_at }`; kind `session`, `samples`, `results`, `visit_finish` | — | title "{visit_label} · samples {from} to {to}"; the reason is the problem's `detail`, as written; "Reference {trace_id}" | the problem+json of the refused call [06 §6.2; 06c §6 "A 4xx other than 401 marks the item failed, with its reason"] | `syncFixtures.failed`: samples 601 to 800 of Site 0614's session, 422, "The server refused these samples: their times fall outside the session.", failed 05:31Z; the rest synced (reason and reference proposed) |
| Last sync | `{ at, outcome, next_try_at }`; outcome `ok`, `failed` | — | "Last synced today 08:12"; another day "Last synced 17 Nov · 21:05"; "Next try in about {minutes} min". The backoff is 30 s, 2 min, 10 min, 30 min, then hourly, with 20 % jitter, so a time is "about" (FA-12) | the sync log on the phone [06c §6] | `.waiting` 05:12Z (08:12); `.failed` and `.allSynced` 05:31Z (08:31) |
| Last contact | instant | days | the silent banner from 3 days | the sync log (proposed; J16-Q2 decides what counts) | `syncFixtures.silent` (proposed): 2026-11-15T05:12Z |
| Connection | `wifi`, `cellular`, `none` | — | the summary and the hint | `expo-network` [06c §2] | `.waiting` cellular; `.uploading` wifi; the offline scenario `none` |
| Upload on Wi-Fi only | boolean, a setting of this phone | — | the Switch | the local settings store, shared with K9 [06c §6] | `.waiting` on; the others off |
| Space left | bytes | MB, GB | "150 MB left" | the phone's storage reading through `expo-file-system` (inferred) | `syncFixtures.lowStorage`: `.waiting` with 150 MB left; the warning starts under 200 MB (proposed, K8-Q4) |
| Count on the tab | integer: sessions and other items waiting or failed | items | the tab's count | `lib/sync` | `.waiting` 1 |
| Person, workspace, zone | display names; IANA zone | — | the header line | `GET /v1/devices/me` [06c §5.4] | `lib/session/mocks/device-session.fixtures.ts` · `deviceSessionFixtures.enrolled` (Hamza Qureshi, "North region", Asia/Riyadh, "Pixel 8") |
| Clock | instant | — | "today" | — | `apps/field/lib/mock/clock.fixtures.ts` · `clockFixtures.referenceMorning` (18 Nov 2026 · 08:40 Asia/Riyadh) |
| Errors | `AppError` | seconds | section 8 | problem+json | `apps/field/lib/mock/problem.fixtures.ts` · `problemFixtures.batchRefused` (422), `.timeout`, `.serverError` (503), `.rateLimited` (429), `.forbidden` (403), `.deviceRevoked` (401); names **proposed** |

Why Site 0614: the clock is 08:40 and today's first visit is due at 09:30, so the waiting session is yesterday's, after the 15:00 baseline at Site 0174 that K13 lists as synced. Site 0614 is D4's and D9's NR_0614_3; its "Standard test" at 2 points, with four tests each (download, upload, latency and the web page load), gives the 8 results. K13's `visitsByDay` needs a matching row: 17 Nov · 16:30, Hamza Qureshi, Site 0614, "Open issue on NR_0614_3", 2 points, "Assigned", "None yet", since nothing has reached the server (proposed).

**Uploads**, sent by `lib/sync` in this order (session, samples, results; pull only, no push in V1), each with an `Idempotency-Key` from the item's UUIDv7 [DID · Offline and sync, Conventions; 06c §6]. Sample batches hold 200, are acknowledged by batch ID and count, and are deduped by sample ID. The server reads the expected count with the session. A session is "Synced" only when the server's counts match what the phone sent; until then it is "Incomplete". Downloads use opaque server cursors. A fully acknowledged session is pruned 7 days later (ADR 0010 · FA-12):
1. `POST /v1/workspaces/{workspaceId}/sessions` [DID · Endpoints], the session.
2. `POST /v1/workspaces/{workspaceId}/sessions/{sessionId}/samples` [DID · Endpoints], in batches, idempotent by sample ID.
3. `POST /v1/workspaces/{workspaceId}/sessions/{sessionId}/results` [DID · Endpoints].
4. `POST /v1/workspaces/{workspaceId}/visits/{visitId}/finish` (**proposed**, K3-Q8).
5. V2: `POST /v1/workspaces/{workspaceId}/visits/{visitId}/photos` [DID · Endpoints], in chunks that resume.

The workspace prefix is **inferred**, as in K2. The download after the uploads is K2's visits read.

**Scenarios** [06c §9]: default `.waiting`; uploading `.uploading`; failed `.failed`; empty `.allSynced`; low storage `.lowStorage`; silent `.silent`; offline; slow network (the progress moves batch by batch); access changed; revoked.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Sync now | Primary "Sync now" in the action bar | `lib/sync` uploads waiting items in order, unless Wi-Fi only holds them, then downloads visits changed since the cursor. Failed items are not resent; "Retry" does that (proposed) [INV · K8; 06c §6] | the device token; the API checks `field_sessions.record` | none | The summary moves to "Uploading", then "Synced"; the live region says "Sync finished. Nothing waiting." | The summary line "Couldn't sync at {time} · next try in {minutes} min"; toast "Couldn't sync. {cause} Nothing was lost. It tries again on its own." 429: "Too many requests. Sync tries again in {seconds} seconds." Disabled, with its hint: offline, stopped, or while syncing |
| Pull to refresh | Pull the body down | The same as Sync now | as above | none | As above | As above |
| Retry | Secondary "Retry" on a failed item | Moves the item back to waiting and starts a sync for it [INV · K8] | as above | none | The item leaves "Couldn't upload"; toast "Sent · {visit_label}" | The item returns with the new reason; toast "Still refused. The reason is under the item." |
| Upload on Wi-Fi only | The Switch | Turns the setting on or off for this phone; K9 shows the same value [DID · Screen map; 06c §6] | the phone's owner | none | The live region says "Uploads now wait for Wi-Fi." or "Uploads now use mobile data too."; waiting items start when allowed | The Switch returns; toast "Couldn't change the setting. Try again." |
| Open a waiting session | Tap a session row | Pushes K6 at `/(app)/visits/{visitId}/sessions/{sessionId}` (proposed) | `visits.read` | none | K6 opens | — |
| Check again | Tertiary in the access-changed banner | `GET /v1/devices/me`, as K2 | the device token | none | Banner leaves; syncing resumes; toast "Syncing again" | Banner stays; the live region says "Still no access" |

A disabled "Sync now" stays focusable and states its reason in the hint under it [06 §8, adapted].

## 8. States

| State | When | Exact copy |
| --- | --- | --- |
| Default | `.waiting`, on mobile data with Wi-Fi only on | Header "Sync queue"; "North region · times in Asia/Riyadh". Summary: Pill "Waiting for Wi-Fi"; "1 session waits on this phone · 1.3 MB"; "Last synced today 08:12". "Waiting": "Site 0614 · Standard test" · "17 Nov · 16:35 to 17:07" · "1,240 samples · 8 results · 1.3 MB" · Pill "Waiting for Wi-Fi". Switch "Upload on Wi-Fi only", on, help "Visits still download on mobile data." Hint under "Sync now": "Uploads wait for Wi-Fi. Visits still download." |
| Foot | always | "Synced sessions stay on this phone for 7 days. Sessions that haven't synced are never removed." [ARCH · Quality targets; 06c §6] |
| Waiting | online, nothing holds the items | Pill "Waiting"; "{count, plural, one {# session waits} other {# sessions wait}} on this phone · {size}" |
| Uploading | `.uploading` | Pill "Uploading"; the Progress; "600 of 1,240 samples"; "Results follow the samples." The row's own Progress and the same words. "Sync now" in its loading form, "Syncing" |
| Incomplete | the server's counts don't match after the last batch; `.incomplete` | Summary: Pill "Incomplete"; "CellScribe has {received} of {expected} {samples, results} for {visit_label}. The phone sends the rest on its own." The row shows the Pill "Incomplete" and a Progress with the same words. Nothing is removed from the phone. "Sync now" stays on |
| Failed | `.failed` | Summary: Pill "1 item couldn't upload"; "The rest is synced. Last synced today 08:31." "Couldn't upload": "Site 0614 · samples 601 to 800" · "The server refused these samples: their times fall outside the session." · "Reference {trace_id}" · "Retry" |
| Empty | `.allSynced` | Pill "Synced"; "Everything on this phone is with CellScribe."; "Last synced today 08:31". In place of "Waiting", EmptyState: "Nothing waiting" · "Tests you record upload on their own. They show here until CellScribe has them." |
| Offline | no connection | Pill "Offline"; "{count, plural, one {# session waits} other {# sessions wait}} on this phone. {count, plural, one {It uploads} other {They upload}} when the phone is back online."; Mist "The phone keeps up to 7 days of sessions." Hint under the disabled "Sync now": "No connection. Sync starts when the phone is back online." [INV · States "Offline"] |
| Low storage | under 200 MB left (`.lowStorage`) | Warning Banner: "**This phone is running low on space.** {size} left. Results waiting here are kept, but a long session may not fit. Sync now, or make room on the phone." |
| Silent | no contact for 3 days (`.silent`) | Warning Banner: "**No sync since {day} {month} · {time}.** CellScribe emails you when a phone goes 3 days without reaching it. Connect to the internet to send what's waiting." |
| Access changed | as K2 | Summary Pill "Syncing stopped". Critical Banner: "**Syncing stopped.** Your access to {workspace} changed, so nothing uploads. Results stay on this phone. Ask your admin to check your role." · "Check again". Hint under the disabled "Sync now": "Syncing stopped. Ask your admin to check your role." |
| Sync failed for now | timeout, network or 5xx | Summary line "Couldn't sync at {time} · next try in about {minutes} min"; the items keep their state; the toast in section 7 |
| Rate limited | 429 | Summary line "Too many requests. Sync tries again in {seconds} seconds." |
| Loading | the outbox read is slow | Skeletons: the summary card and two rows; `accessibilityState={{ busy: true }}` |
| Revoked | 401 `device-revoked` | No K8 state: the phone is wiped and K1 opens with "This phone was removed from {workspace}." [06c §5.2 step 8] |
| Expired or too old | 401 `device-expired`, or 426 `app-too-old` | No K8 state: nothing is wiped, items stay, K1's expired state or `/update` opens [K1 §8] |
| Photos (V2) | `field_kit` | A row "{visit_label} · {count} photos" · "{size}" with its own Progress; chunks resume after a dropped connection [DID · Offline and sync] |

Partial data, not enough data, stale, waiting for approval and validation do not apply: K8 holds no KPI data, verdict, approval or form; a long silence is the silent banner.

## 9. Overlays and emails

- No overlay opens. Nothing on K8 deletes data, so O13 is not used (K8-Q3).
- **M10 Service alert** reaches the field engineer when a phone is silent for three days [INV · M10; ARCH · Operations]; the silent banner names it. K8 sends no email.

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Compact, 360 × 640 | As in section 4. The counts line wraps under the time line; the reference wraps; the summary and one row show above the action bar |
| Standard, 412 × 915 | As in section 4 |
| Large, 600 and wider | One column, at most 560 wide, centred [06c §9] |
| Landscape | One column; the summary scrolls with the body; the action bar and tab bar stay |
| Font scale to 200 % | Every line wraps; Pills wrap under the title; "Retry" stays full width; the Switch keeps its label at the start and moves under it when the label takes two lines |

## 11. Motion

- Progress bars grow with each acknowledged batch over the theme's short duration; with reduce motion, they jump to the new value.
- A synced row leaves with a fade; a new failed item fades in. With reduce motion, they appear and leave at once.
- The `refresh-cw` icon turns while syncing; with reduce motion, it stays still and the word carries the state.
- Pull to refresh uses the platform's indicator.

## 12. Accessibility

- `h1` "Sync queue"; section titles are headers. The summary card is a polite live region (`accessibilityLiveRegion="polite"`; on iOS an announcement), which speaks a change of state and progress at 25, 50, 75 and 100 %, never every batch.
- Each Progress has `accessibilityRole="progressbar"` with `accessibilityValue` `{ min: 0, max: total, now: sent, text: "600 of 1,240 samples" }`.
- Session rows read as one button: "Site 0614, Standard test, 17 November 16:35 to 17:07. 1,240 samples, 8 results, 1.3 megabytes. Waiting for Wi-Fi."
- Failed rows: the reason and the reference are text; "Retry" is named "Retry samples 601 to 800 from Site 0614". The reference is spelt out character by character on request (TalkBack's reading controls), and is selectable to copy.
- The Switch is named "Upload on Wi-Fi only" with its help as the hint.
- Pull to refresh's equivalent is "Sync now".
- Focus order: header, summary, banners, failed items, waiting items, the Switch, the foot, the action bar, the tab bar.
- Targets 48 with 8 between; status is an icon and a word; AA in both themes, checked in Daylight in sunlight [06c §8].

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (jest-expo and Testing Library, unless marked Maestro) |
| --- | --- | --- |
| 1 | `.waiting` shows one session with 1,240 samples, 8 results and its size, the last sync time and the Wi-Fi state | "K8 lists waiting items by session with their sizes" |
| 2 | `.uploading` shows the progress in samples, then results, and announces it at 25 % steps only | "K8 shows and announces upload progress" |
| 3 | `.failed` shows the refused batch with its reason and reference; "Retry" resends only that item | "K8 shows a failed item and retries it" |
| 4 | "Sync now" runs one sync; it is disabled with its hint offline, stopped and while syncing | "K8 syncs now, or says why it can't" |
| 5 | With Wi-Fi only on and mobile data, uploads wait and visits still download; turning it off starts them | "K8 holds uploads for Wi-Fi only" |
| 6 | Offline shows the waiting items and the 7-day line; the items upload when the connection returns, with no duplicate | Maestro: "K8 uploads once the phone is back online" |
| 7 | Under 200 MB left the storage banner shows; after 3 days without contact the silent banner shows | "K8 warns of low space and a silent phone" |
| 8 | A 403 shows the access-changed state and keeps every item; a 401 wipes the phone and opens K1 | "K8 stops syncing when access changes" |
| 9 | `.allSynced` shows the empty state and the success Pill | "K8 shows an empty queue" |
| 10 | The tab count matches the items waiting, incomplete and failed | "K8 keeps the tab count in step" |
| 12 | A session whose server counts differ shows "Incomplete" with both counts, and becomes synced only when they match | "K8 shows an incomplete session until the counts match" |
| 13 | After failures the next try follows 30 s, 2 min, 10 min, 30 min, then hourly, within 20 % jitter | "K8 backs off between tries" |
| 11 | Rows, Progress bars and the Switch read as written; targets are 48 | "K8 meets its accessibility checks" |

**Before the V1 build:**
- **K8-Q1 · Where the sync state lives.** Settled in the group review (main thread, 20 Nov 2026): K2, K3, K5 to K8 and the tab bar read it, and features never import each other, so the engine, the outbox repository, the store and the fixtures live in `lib/sync` (`apps/field/lib/sync/mocks/sync.fixtures.ts`), K8's own components in `features/sync`, and a shared read of a visit's sessions in `lib/db` for K3 and K6 [06c §3]. The engine's protocol is FA-12, settled below.
- **K8-Q2 (user) · "Upload on Wi-Fi only".** The DID puts it on the Sync screen and lists "data saver" under Settings [DID · Screen map]; 06c makes it a K9 setting shown on K8 [06c §6]. Options: (a) one setting with a switch on K8 and on K9, for uploads only, so visits always download and "Retry" waits for Wi-Fi too; (b) K9 only, with K8 showing its value; (c) uploads and downloads both. Recommendation: (a).
- **K8-Q3 (user) · Items the server keeps refusing.** Options: (a) they stay on the phone until retried, are never pruned, and show their reference for support; (b) "Remove" after O13's long form, which states what is lost. Recommendation: (a) for V1; a phone that must be cleared is revoked on J16.
- **K8-Q4 (user) · The storage warning.** 200 MB left (proposed); whether K5 refuses a new session below a lower floor is K5's. Recommendation: accept 200 MB.
- **K8-Q5 (user) · The silent banner on the phone** after 3 days without contact, matching M10 [INV · M10; ARCH · Operations]. Recommendation: accept, once J16-Q2 fixes what counts as contact.
- Signing out with items waiting is P89 (K9).

**Settled by ADR 0010 (20 Nov 2026):**
- **K8-Q6 · ADR 0010 (FA-12):** opaque server cursors; sample batches of 200, acknowledged by batch ID and count, deduped by sample ID; order session, samples, results, with the expected count; "complete" only when counts match; backoff 30 s, 2 min, 10 min, 30 min, then hourly, with 20 % jitter; the 7-day prune runs from full acknowledgement. Whether "Sync now" resends failed items is not answered: the spec keeps "no" (**proposed**); "Retry" does that.
- **Background uploads · ADR 0010 (FA-11):** best effort through Expo's background task module, network required, at most every 15 minutes, uploads only.

**Settled in the group review (main thread, 20 Nov 2026):**
- The sync fixtures live at `apps/field/lib/sync/mocks/sync.fixtures.ts`, not in `features/sync/mocks/` (K8-Q1 answered).
- The waiting session's results are 8, since the standard test runs four tests at its 2 points.
- Problem fixtures come from `apps/field/lib/mock/problem.fixtures.ts`.

**For a later step:**
- Contract (step 2.5): the samples and results answers and how a resumed batch is acknowledged; the problem type and `detail` for a refused batch; the finish write; the photos chunks (V2).
- Phase 7: `expo-network` and the storage reading checked against their documentation (ADR 0006); the scenario menu's offline, slow network, revoked and access-changed entries [06c §9].
