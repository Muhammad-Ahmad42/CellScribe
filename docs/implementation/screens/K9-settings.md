# K9 · Settings

Step 1C, group K · 20 Nov 2026. A phone spec in the form of 06c §9. Sources in brackets use the tags of 02 and 06c; **confirmed**, **inferred**, **proposed** and **decision** mean what they mean in 02. The FA-n points are open in 06c §11; FA-1 to FA-7 and FA-16 are now decisions P87 to P94 (02b §4), and this spec follows them.

## 1. Identity

| | |
| --- | --- |
| ID and name | K9 · Settings [INV · K9] |
| Route | `/(app)/(tabs)/settings`, the third tab [06c §4]. **Proposed:** `/(app)/settings/licences`, pushed over the tabs, for the licence notices |
| Release | V1, flag `field` [06b · K9; 06c §4] |
| Label | **Inferred** [INV · K9]: theme ("light is easier to read in sunlight"), units, account and device, with "Sign out", are the inventory's. Units, the speed-test server and sign-out are also the database design's settings row, which works offline [DID · Screen map]. "Upload on Wi-Fi only" is the database design's sync row, set here and on K8 [DID · Screen map; 06c §6; K8 §7]. The licence notices ship with the app [ARCH · Third-party components; 06c §10]. The notifications row is K2's proposal [K2 §7]. Each field carries its own label in section 6 |
| Can see it | The person whose phone is enrolled: a device token, behind the guard [06c §4]. The same after their access changed |
| Can act on it | Display, sync and notification settings: the person on this phone; they stay on the phone, and no capability applies. "Sync now": `field_sessions.record`, field engineer [07b §4]. "Sign out": any valid device token (inferred, so a person whose access changed can still sign out) |

## 2. Reference

No board exists for the phone [06c §9]. K9 follows "Forms and settings", the Inputs and Cards boards [reference-design], moved to the phone kit as J1 is on the web: `reference/screenshots/inputs--daylight.png` and `cards--daylight.png` (Daylight, the phone's default). The account part follows J1's "Details" card, read only. The header is K2's and K8's. The sign-out confirmation is a `Sheet` in O13's short form [INV · O13], built as K3's finish Sheet is [K3 §8].

## 3. Purpose, entry points and exits

Let a field engineer choose how the app looks and when it uploads, see who and where this phone is enrolled to, read the licence notices, and sign out without losing results [INV · K9; DID · Screen map].

- **Entry points.** The Settings tab, from any tab [06c §4]. K2's "Not now" on its notifications banner points here [K2 §7].
- **Exits.** The other tabs; the Sync tab (K8) from "Open sync queue"; the licences screen and back; Android's notification settings and back; K1 after "Sign out", or after a wipe for `device-revoked` [06c §5.2 steps 8 and 10].
- **Offline.** Everything works without signal except "Sign out" and "Sync now" [DID · Screen map, "Offline: Yes"].

## 4. Layout

In dp from the theme [06c §8, §9; 05 §4.1, §5]:

| Region | Rule |
| --- | --- |
| Safe areas | Edge to edge; the top inset above the header, the tab bar above the gesture inset |
| Header | `PageHeader` (phone form), as K2 and K8: padding 16 at the sides, 16 above, 8 below; `h1` "Settings" at 24/32, weight 600; a Mist line at 14/20 |
| Body | Scrolls. Inline padding 16, bottom 32 above the tab bar; one column, at most 560 wide, centred |
| Sections | Eight Cards, 24 apart (`--spacing-6`), each with an `h2` in `text-section-heading` (16/24) and its rows. Rows are ListRows at least 48 high: the label at the start, the value or control at the end, wrapping under the label when they don't fit. Help in Mist `text-meta` under its row |
| Tab bar | `BottomBar` (phone form): Today, Sync with its count, Settings current [06c §4; K2 §5] |

No bottom action bar: "Sign out" is rare and destructive, so it sits at the end of the body, never pinned under the thumb (inferred).

Sections, in the inventory's order, with the two sync parts after the display:
1. **Display:** "Theme" and "Distance", each a SegmentedControl.
2. **Sync:** "Upload on Wi-Fi only", a Switch.
3. **Notifications:** "Visit notifications", its state and one Button (proposed [K2 §7]).
4. **Speed tests:** "Speed-test server", read only.
5. **Account:** "Name", "Workspace", "Role", read only.
6. **This phone:** "Model", "System", "App version", "Enrolled", "Last sync", read only.
7. **About:** "Server", read only; "Open-source licences", a link row.
8. **Sign out:** a line, a banner slot, "Sync now" or "Open sync queue" when items wait, then "Sign out".

**Licences screen** (proposed): `PageHeader` with back and the title "Open-source licences"; one line; one ListRow per part, its name and version, with the licence in Mist. A row opens a Sheet with the notice text and "Close".

## 5. Components

- **Phone kit** [06c §3]: `PageHeader` (phone form), Card, ListRow (value, switch, link), SegmentedControl, Switch, Banner (info, warning, critical), Button (secondary, tertiary, danger-quiet, danger), Sheet, Skeleton, Toast, `BottomBar` with K2's proposed count [K2 §5]. Card, SegmentedControl, Switch, Skeleton and Toast mirror the web kit's names [components]; 06c §3 covers them with its "…". On the phone, the Switch and each segment reach 48 dp of hit area, where the web draws them 24 and 30 high.
- **No new component.**
- **Feature parts** (`features/settings/components/`, inferred): `display-section`, `sync-section`, `notifications-section`, `speed-test-section`, `account-section`, `phone-section`, `about-section`, `sign-out-section`, `sign-out-sheet`, `licence-list`, `licence-sheet`. Store `settings-store` (the sign-out step and the open Sheet). Hooks `use-sign-out-state`, `use-licences`. Copy namespace `settings`.
- **Lib** (inferred: `lib` modules read these, and `lib` never imports a feature [06c §3]): `lib/preferences` holds the preferences store and its repository, read by `lib/theme`, `lib/format` and `lib/sync`, and by K8's Switch. `lib/session` holds the device session and the sign-out. `lib/sync` holds the sync summary (`useSyncSummary`, K2 §5) and "Sync now".

## 6. Data

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Theme | enum `daylight`, `midnight` | — | Segments "Light", "Dark" (K9-Q5); default `daylight` [INV · K9; P91] | none: the `lib/preferences` repository, a settings table in the local database | `features/settings/mocks/preferences.fixtures.ts` · `preferenceFixtures.defaults`, `.darkWifiOnly` |
| Distance | enum `metric`, `imperial` | m and km, or ft and mi | Segments "Metric", "Imperial"; default `metric` (**decision**, K9-Q1) | the same | the same |
| Upload on Wi-Fi only | boolean | — | Switch; default off (proposed, K9-Q6) | the same, shared with K8's Switch; `lib/sync` reads it [DID · Screen map; 06c §6; K8 §6] | the same |
| Visit notifications | `granted`, `denied`, `undetermined` | — | "On" or "Off", and one Button (section 8) | `expo-notifications` · `getPermissionsAsync()` (inferred [06c §2; K2 §6]) | the scenario menu, as K2 |
| Speed-test server | `{ name, url }` or null | — | the name, the host in Mist under it; null is a dash with its reason. The session token is never shown or logged | `GET /v1/devices/me` → `speed_test_server` [06c §5.4; ARCH · Integrations] | `lib/session/mocks/device-session.fixtures.ts` · `deviceSessionFixtures.enrolled` ("North region speed test", `https://speedtest.example.com`); `features/settings/mocks/settings.fixtures.ts` · `settingsFixtures.noSpeedTestServer` |
| Name | string | — | "Hamza Qureshi" | the same → `user.display_name` | `.enrolled` |
| Workspace, time zone | string, IANA zone | — | "North region · times in Asia/Riyadh", the header line, as K8 | → `workspace.name`, `workspace.time_zone` | `.enrolled` |
| Role | enum | — | "Field engineer", the role's name as J4 shows it | → `membership.role` (**inferred**: 06c §5.4 lists capabilities, not the role; K9-Q7) | `.enrolled` |
| Model | string | — | "Pixel 8" | the phone: `expo-device` · `modelName` | `lib/device/mocks/phone.fixtures.ts` · `phoneFixtures.pixel8` |
| System | string | — | "Android 14" | `Platform.OS` and `expo-device` · `osVersion` | `phoneFixtures.pixel8` |
| App version | semver | — | "1.2.0", tabular | the build (K1 §6) | `phoneFixtures.pixel8` |
| Enrolled | RFC 3339, UTC | — | "16 Nov 2026 · 08:12", in the workspace zone | `GET /v1/devices/me` → `device.enrolled_at` (**inferred**; K9-Q7) | `.enrolled` (`2026-11-16T05:12:00Z`) |
| Last sync | RFC 3339, UTC, or null | — | "Today 08:31" or "17 Nov · 21:05", as K8; null is "Not synced yet" | `useSyncSummary` → `last_synced_at`, from the sync log [06c §6; K2 §6] | `features/settings/mocks/sign-out.fixtures.ts` · `signOutFixtures.allSynced` (05:31Z, as K8's `.allSynced`), `.neverSynced` |
| Waiting and failed | integers | items | the sign-out Banner | `useSyncSummary` → `waiting_count`, `failed_count`, `wifi_only`, `connection` [K2 §6] | `.allSynced` (0, 0); `.waiting` (1, 0; Wi-Fi only on, mobile data, as K8's `.waiting`); `.failed` (0, 1, as K8's `.failed`) |
| Server | name and host | — | "CellScribe", "api.example.com" in Mist | the vault in `lib/session`, set in K1 step 1 | `deviceSessionFixtures.enrolled` · `server` |
| Licences | list of `{ name, version, licence, text }` | — | "React Native 0.88.1", "MIT" in Mist | `assets/licences.json`, made at build time from the app's packages, its Android libraries and its fonts (proposed; the tool is chosen in Phase 7) | `features/settings/mocks/licences.fixtures.ts` · `licenceFixtures.sample`: React, React Native and Expo (MIT), MapLibre (BSD-3-Clause) [ARCH · Third-party components], Inter (SIL Open Font License) [DID · Design system] |
| Sign out | — | — | 204 | `POST /v1/devices/me/sign-out`, device token [06c §5.4] | `signOutFixtures.*`; `apps/field/lib/mock/problem.fixtures.ts` · `problemFixtures.deviceRevoked`, `.timeout`, `.serverError` |
| Access changed | — | — | section 8 | a 403 on a device call, or a 404 on `/v1/devices/me` [06c §5.2 step 9; K2 §8, K2-Q6] | `deviceSessionFixtures.accessChanged`; `problemFixtures.forbidden` |
| Connection | boolean `isConnected` | — | — | `expo-network`, as K1 | `phoneFixtures.offline` |
| Clock | instant | — | "Today" against it | the phone | `apps/field/lib/mock/clock.fixtures.ts` · `clockFixtures.referenceMorning` (18 Nov 2026, 08:40, Asia/Riyadh) |

Data path [06c §6]: fixtures → mock service → local repository → Zustand store → component. `lib/session` caches `GET /v1/devices/me` in the local database, so K9 reads the last answer offline. Preferences have no service: the repository is their only source. Components read `lib` and feature stores through hooks.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Change the theme | a segment of "Theme" | the preferences store saves it; the theme provider sets NativeWind's colour scheme at once, so every class resolves to the other theme's tokens (P94) | the person on this phone | none | the app redraws in that theme; the segment is selected | the segment returns; Toast "Couldn't change the setting. Try again." (K8's copy) |
| Change the distance unit | a segment of "Distance" | saved; `lib/format` writes distances with it from then on | the person on this phone | none | the segment is selected | as above |
| Upload on Wi-Fi only | the Switch | saved; `lib/sync` holds uploads until the phone is on Wi-Fi; K8's Switch shows the same value | the person on this phone | none | the announcement "Uploads now wait for Wi-Fi." or "Uploads now use mobile data too.", as K8 | as above |
| Turn on notifications | secondary "Turn on notifications", with the permission undetermined | the system dialog [DID · Permissions] | the person on this phone | the system dialog | the row reads "On" | denied: the row reads "Off" with its help; reminders stay inside the app [DID · Permissions] |
| Open notification settings | tertiary "Open settings", with the permission denied | `Linking.openSettings()`, React Native's own; the row reads the permission again when the app returns to the front | the person on this phone | none | the row's new state | — |
| Refresh the account | K9 opens with a connection; "Retry" | `GET /v1/devices/me`, cached; each sync also reads it [06c §6] | device token | none | the values update in place | the error state; the cached values stay |
| Check again | tertiary in the access-changed Banner | `GET /v1/devices/me`, as K2 and K8 | device token | none | the Banner leaves; Toast "Syncing again" | the Banner stays; the announcement "Still no access" |
| Open the licences | the "Open-source licences" row | pushes `/(app)/settings/licences` | anyone with the app | none | the list opens | — |
| Read a licence | a row on the licences screen | opens a Sheet with the notice text | anyone with the app | none | — | — |
| Sync now | secondary in the sign-out section, while items wait and none failed | `lib/sync` · `syncNow()`, K8's action: uploads unless Wi-Fi only holds them [K8 §7] | `field_sessions.record` [07b §4] | none | the count falls; at 0 the Banner goes, "Sign out" enables, and the announcement says "Sync finished. Nothing waiting.", as K8 | K8's toast "Couldn't sync. {cause} Nothing was lost. It tries again on its own." |
| Open sync queue | secondary in the sign-out section, while an item failed | switches to the Sync tab, where "Retry" lives [K8 §7] | the person on this phone | none | K8 shows | — |
| Sign out | danger-quiet "Sign out", enabled with nothing waiting or failed and a connection | the Sheet; then `POST /v1/devices/me/sign-out` with an `Idempotency-Key`; on 204, the wipe (K1 §7); K1 with "You signed out." | a valid device token | Sheet, O13's short form (section 9) | K1's signed-out banner | 401 `device-revoked`: the wipe, then K1's removed banner. Time-out or 5xx: critical Banner "**Couldn't sign out.** Nothing was deleted. Try again." Nothing is wiped before the 204 |

Without a connection, "Sign out" is disabled with its reason (inferred, K9-Q4): signing out revokes the token on the server, so J16 never lists as silent a phone that has already gone.

## 8. States

| State | When | Exact copy |
| --- | --- | --- |
| Default | `deviceSessionFixtures.enrolled`, `preferenceFixtures.defaults`, `signOutFixtures.allSynced`, notifications granted | Header "Settings"; line "North region · times in Asia/Riyadh". **Display:** "Theme", segments "Light" and "Dark", help "Light is easier to read in sunlight."; "Distance", segments "Metric" and "Imperial", help "Signal readings are always in dBm and dB, and speed tests in Mbps." **Sync:** "Upload on Wi-Fi only", help "Results wait on this phone until it joins Wi-Fi. Tests and visit downloads still use mobile data." **Notifications:** "Visit notifications", "On", help "CellScribe tells you when a visit is assigned to you." **Speed tests:** "Speed-test server", "{name}", "{host}", help "Set by your workspace. The same server is used before and after a change." **Account:** "Name", "Workspace", "Role"; Mist "To change your name, use CellScribe on the web." **This phone:** "Model", "System", "App version", "Enrolled", "Last sync". **About:** "Server", "{serverName}", "{host}"; "Open-source licences". **Sign out:** line "Signing out deletes CellScribe's data from this phone. To use it again, you'll need a new code from your admin." Button "Sign out" |
| Notifications off | permission `undetermined` | "Visit notifications", "Off", help "Turn them on to hear when a visit is assigned to you." Button "Turn on notifications" |
| Notifications refused | permission `denied` | "Visit notifications", "Off", help "Reminders show inside the app only. Turn them on in Android's settings." Button "Open settings" |
| Loading | the first open after enrolment, before `/v1/devices/me` is cached | The Account rows and "Enrolled" as 48-high Skeletons, read as busy; every other row shows at once |
| Offline | `isConnected` false; `phoneFixtures.offline` | Under the Account heading, Mist "Last checked {time}." "Sign out" disabled, reason "Signing out needs a connection"; the sign-out line gains "Signing out needs a connection, so CellScribe can remove this phone from {workspaceName}." Every setting still works |
| Error | the refresh fails with a connection; `problemFixtures.timeout`, `.serverError` | Under the Account heading, Mist "Couldn't refresh your account details. Showing what this phone last had." Tertiary "Retry". "Reference {traceId}" when there is one |
| Partial data | no speed-test server; `settingsFixtures.noSpeedTestServer` | "Speed-test server" shows "—", with Mist "Not set for {workspaceName}. Ask your admin." K5 says what this means for its tests |
| Items waiting (P89) | `signOutFixtures.waiting` | Warning Banner in the sign-out section: "**{count, plural, one {# item hasn't} other {# items haven't}} synced yet.** Sync before you sign out, so nothing is lost." Buttons "Sync now", then "Sign out" disabled, reason "Sync first". While Wi-Fi only holds the uploads, Mist under "Sync now": "Uploads wait for Wi-Fi. Join Wi-Fi, or turn off Upload on Wi-Fi only." |
| Item failed (P89) | `signOutFixtures.failed` | Warning Banner: "**{count, plural, one {# item couldn't} other {# items couldn't}} upload.** Retry it in the sync queue before you sign out, so nothing is lost." Buttons "Open sync queue", then "Sign out" disabled, reason "Sync first" |
| Syncing | "Sync now" runs | "Sync now" in its loading form, "Syncing", as K8 |
| No permission: access changed | `deviceSessionFixtures.accessChanged` | Critical Banner at the top of the body, K2's and K8's: "**Syncing stopped.** Your access to {workspaceName} changed. Your visits and results stay on this phone. Ask your admin to check your role." Tertiary "Check again". With items waiting, the sign-out Banner reads "**{count, plural, one {# item can't} other {# items can't}} sync while your access is changed.** Ask your workspace admin to restore it, or to remove this phone." "Sync now" is hidden and "Sign out" disabled, reason "Items can't sync yet". With nothing waiting, "Sign out" works |
| Confirm sign-out | "Sign out" | Sheet: title "Sign out of CellScribe?"; body "This phone leaves {workspaceName}, and CellScribe's data on it is deleted. Your synced results stay in CellScribe. To use this phone again, you'll need a new code from your admin."; buttons "Stay signed in", "Sign out" |
| Signing out | the request runs | The Sheet's "Sign out" in its loading form; "Stay signed in" disabled; announcement "Signing out" |
| Sign-out failed | time-out or 5xx | The Sheet closes; critical Banner in the sign-out section: "**Couldn't sign out.** Nothing was deleted. Try again." "Reference {traceId}" when there is one |
| Success | a setting changes; the sign-out answers 204 | A setting: no message, the control shows its new value. Sign-out: K1's "**You signed out.** CellScribe's data was deleted from this phone." |
| Licences | the licences screen | Title "Open-source licences". Line "CellScribe is built with these open-source parts. Each keeps its own licence." Rows "{name} {version}", Mist "{licence}". Sheet: title "{name}", the notice text, button "Close" |

Do not apply: Empty, Not enough data, Stale, Waiting for approval and Validation. K9 holds no list that can be empty and no typed input; how long ago the phone last synced is K8's silent banner.

## 9. Overlays and emails

- **The sign-out Sheet** carries O13's short form for a destructive action [INV · O13]: nothing is typed, since the phone's own person signs it out. It is the phone kit's Sheet, as K3's finish Sheet, not a web overlay; O13's spec, written with the overlays, should name this phone form. The licence Sheet is a plain Sheet.
- No email. The sign-out is written to the workspace's audit chain (inferred, as the enrolment is [06c §5.2 step 4]), and J16 drops the phone from its list.

## 10. Responsive behaviour

| Size | Behaviour |
| --- | --- |
| Compact phone, 360 × 640 dp | The sections scroll; the segments and the Switch stay at the end of their rows; long values such as the server's host wrap under the label |
| Standard phone, 412 × 915 | As section 4 |
| Large screen, 600 dp and wider | One column, at most 560 wide, centred; the tab bar spans the screen |
| Landscape | The same column; the header scrolls away with the body, so more rows fit |
| Font scale up to 200 % | Every row's control or value moves under its label; the segments keep their two labels on one row, or stack when they don't fit; the Sheet scrolls and its buttons stack, the destructive one at the bottom; nothing truncates |

## 11. Motion

- A theme change redraws at once, with no cross-fade (inferred: the whole tree redraws).
- The Switch's thumb and the segments move with the system's own animation.
- Sheets slide up over the scrim over `--dur-panel` (200 ms), as K3's; Banners fade in over `--dur-menu` (160 ms); a Toast slides in over `--dur-panel`.
- The licences screen pushes with the native stack's default transition.
- Reduce motion (`AccessibilityInfo.isReduceMotionEnabled()`): Sheets, the Toast and the push fade; nothing moves beyond a fade [06c §8]. A busy button's icon stays still.

## 12. Accessibility

- **Headings.** The title and each section's heading carry `accessibilityRole="header"`. Arriving on the tab puts focus on the title.
- **Controls.** "Theme" and "Distance" are each a `radiogroup` named by their label, with `radio` segments and `accessibilityState.checked`. The Switch has `accessibilityRole="switch"`, `accessibilityState.checked`, the label "Upload on Wi-Fi only" and its help as the hint, as K8's. Every control reaches 48 dp, with 8 between targets.
- **Read-only rows** are one focusable unit each, read as label then value ("Model, Pixel 8"). A dash is read with its reason: "Speed-test server, not set for North region. Ask your admin."
- **Links and buttons.** "Open-source licences" has `accessibilityRole="button"` and the hint "Opens the list". A disabled "Sign out" stays focusable, is read as disabled, and gives its reason as the hint.
- **The Sheet.** It traps focus and starts on its title; Android's back and "Stay signed in" close it; focus then returns to "Sign out".
- **Live regions.** The setting announcements and the "Sync now" lines are polite; the sign-out failure and the access-changed Banner are `alert`s, assertive. The Sync tab's count is part of its name, as K2 sets it.
- **Order.** Title and line, then the sections in order, each heading before its rows, then the tab bar.
- **Sunlight.** Daylight is the default [INV · K9]; AA contrast in both themes, Mist included; statuses are an icon and a word. Under P91 the phone draws no glass, so K9 has no "Solid surfaces" switch like J1's.

## 13. Acceptance criteria, tests and open questions

Unit tests use jest-expo and Testing Library; flows use Maestro on an emulator (proposed) [06c §9].

| # | Acceptance criterion | Test |
| --- | --- | --- |
| 1 | With the default fixtures, every row shows section 8's copy and the values of section 6 | "K9 shows the settings, account and phone" |
| 2 | A new phone starts in Daylight; choosing "Dark" redraws at once and survives a restart | "K9 switches and keeps the theme" |
| 3 | "Distance" changes how `lib/format` writes distances | "K9 sets the distance unit" |
| 4 | Turning on "Upload on Wi-Fi only" here shows on K8's Switch, and on mobile data nothing uploads | "K9 and K8 share Upload on Wi-Fi only" |
| 5 | Each notification permission state shows its row and Button; "Open settings" reads the state again on return | "K9 shows the notification permission" |
| 6 | Every time is in Asia/Riyadh with the zone named; "Today 08:31" against the reference clock | "K9 shows times in the workspace zone" |
| 7 | A missing speed-test server is a dash with its reason, never blank | "K9 explains a missing speed-test server" |
| 8 | With items waiting or failed, "Sign out" is disabled with its reason, and "Sync now" or "Open sync queue" shows; at 0 it enables | "K9 blocks sign-out while items wait" |
| 9 | Offline, "Sign out" is disabled with its reason and the settings still change | "K9 works offline" |
| 10 | "Sign out" opens the Sheet; "Stay signed in" sends nothing and returns focus | "K9 confirms before signing out" |
| 11 | On 204 the wipe runs and K1 shows the signed-out banner; on 5xx nothing is deleted | "K9 signs out and wipes the phone" |
| 12 | A 401 `device-revoked` during sign-out wipes and shows K1's removed banner | "K9 handles a phone already removed" |
| 13 | `.accessChanged` shows K2's banner, hides "Sync now", and lets a phone with nothing waiting sign out | "K9 shows changed access" |
| 14 | The licences screen lists every entry of `licenceFixtures.sample` and opens each notice | "K9 shows the licence notices" |
| 15 | Emulator: change the theme, sync the waiting item, sign out, land on K1 | Maestro: "K9 syncs, then signs out" |
| 16 | TalkBack reads each control's role, state and reason; at 200 % font scale on 360 × 640 nothing is clipped | Maestro: "K9 works with TalkBack and large text" |

**Approved by the user on 20 Nov 2026 (02b §4):**

- **K9-Q3 · P89:** signing out is blocked until results sync, with "Sync now". With access changed and items waiting, or an item refused for good, it stays blocked, and the admin removes the phone on J16.

**Before the V1 build:**
- **K9-Q1 (user) · Units.** The inventory names "units" and no source says which. Options: (a) distance only, metric by default, with dBm, dB and Mbps fixed; (b) also throughput in kbps; (c) no setting, metric throughout as on the web. Recommendation: (a). The spec is written for (a).
- **K9-Q2 (user) · Data saver.** The database design's settings row names a "data saver" [DID · Screen map]; no other source does. Options: (a) it is "Upload on Wi-Fi only"; (b) a second setting, whose effect no source gives. Recommendation: (a), with K8-Q2.
- **K9-Q4 (user) · What signing out costs.** It revokes the token [06c §5.2 step 10], so coming back needs a new code from the admin, and it needs a connection. Recommendation: accept both; the line and the Sheet say so.
- **K9-Q5 (user) · Theme names (default approved, P91).** Daylight by default, with Midnight in K9, is approved. Still open, the names: "Light" and "Dark", J1's words, or the themes' names "Daylight" and "Midnight". Recommendation: J1's words, so both apps read alike.
- **K9-Q6 (user) · "Upload on Wi-Fi only" by default.** No source gives it. Recommendation: off, so results reach the server sooner; field tests use mobile data anyway.
- **K9-Q7 (architect) · What `/v1/devices/me` returns, still open in part.** K9 needs the role and the device's enrolment time, which 06c §5.4 does not list. ADR 0010 adds `min_app_version` (FA-9) and the speed-test pass (FA-14: HMAC-signed, scoped to the device and the workspace, 24 hours, renewed on every read); the role and the enrolment time are not answered.
- **K9-Q8 (architect) · Where the speed-test server is set (FA-14).** No screen sets it: 06c §5.4 only returns it. Recommendation: J6 shows it read only, and a self-hosted install uses the LibreSpeed container of its own bundle [ARCH · Third-party components].

**Settled in the group review (main thread, 20 Nov 2026):**
- The phone is a Pixel 8 on Android 14 with app version 1.2.0.
- The theme switch sets NativeWind's colour scheme; the phone is styled with Tailwind classes and tokens only (P94), not with a theme object.
- Problem fixtures come from `apps/field/lib/mock/problem.fixtures.ts`.

**For a later step:**
- **Overlays:** O13's spec names the phone's Sheet form.
- **Contract (step 2.5):** the fields of `/v1/devices/me`; the sign-out endpoint needs only a valid token.
- **Phase 7:** the tool that writes `assets/licences.json` from the packages, the Android libraries and the fonts, approved with Phase 7's dependencies.
