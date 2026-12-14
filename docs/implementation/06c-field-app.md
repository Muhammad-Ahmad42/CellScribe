# Field app

Step 1C, group K · 20 Nov 2026. The plan for `apps/field`, the React Native app built with Expo: its stack, folders, routes, sign-in and enrolment (K1), data path and offline sync, telephony, look and feel, and the form its specs take. The app is built in Phase 7 [MP 10]. Labels and source tags as in 02. The user approved the sign-in flow and FA-1 to FA-7 and FA-16 as P86 to P94 on 20 Nov 2026 (02b §4); the architect's points, FA-8 to FA-15 and FA-17, with K1-Q6, were settled by ADR 0010 (accepted 20 Nov 2026) and are applied here, cited as [0010 · ID] or [0010 · Rn] for its rule n.

Sources: [INV · K]; [DID · Field app UX, Endpoints, Offline and sync]; [ARCH · Decisions 7 and 12; Integrations; Security "Mobile"; Quality targets; Deployment]; [PLAN · Field app]; ADR 0005 §7; 0007 F6; 0009 C3; 02 · N9.

## 1. Principles

- **One codebase, Android first.** React Native with Expo and a Kotlin telephony module [ARCH · Decision 12]. Android carries the radio view and the tests in V1; a lighter iOS app follows in V2, without the radio view [INV · K; PLAN · Field app].
- **Offline first.** Every screen works without signal. Visits and test plans download in advance, a phone keeps seven days of sessions, and results sync later without duplicates [DID · Offline and sync; ARCH · Quality targets].
- **One hand, outdoors.** Targets of at least 48 dp, primary actions at the bottom within reach of a thumb, a theme readable in sunlight, large readings with the unit beside each [INV · K; DID · Built for the field].
- **The API directly.** The app calls FastAPI over HTTPS with a device token bound to the person and the phone, never through the web tier [ADR 0005 §7; ARCH · Integrations].
- **The web's rules where they apply.** TypeScript strict with no `any`, Zod at the boundaries, generated contract types, one component per file, the comment and size rules, tokens only, plain sentence-case copy. Business rules stay in the API: the phone records and shows, and the API computes verdicts (K7).

## 2. Stack

Versions read from the npm registry and the Expo SDK 58 documentation on 20 Nov 2026 (ADR 0006, "Field app"). A record, not a pin: the versions are pinned with `npx expo install` when the app is created in Phase 7.

| Need | Choice | Why |
| --- | --- | --- |
| Runtime | `expo` 58, `react-native` 0.88 | The architecture's choice [ARCH · Decision 12] |
| Routes | `expo-router`, file based, with `Stack.Protected` guards | One guard keeps K1 apart from the rest (section 4) |
| Sign-in | `expo-auth-session` with `expo-web-browser`: OpenID Connect, Authorization Code with PKCE, in the system browser | Keycloak serves sign-in [ARCH · Decision 7]; passwords are never typed into the app |
| Secrets | `expo-secure-store`, encrypted by a key in the Android Keystore | Holds the device token, the database key and the speed-test session token only |
| Local store | `expo-sqlite` built with SQLCipher (`useSQLCipher: true`) | "Local data is encrypted" [ARCH · Security "Mobile"]; "Local SQLite queue" [ARCH · Quality targets] |
| Random values | `expo-crypto` | The database key; UUIDv7 bytes for every sample, result and photo [DID · Offline and sync] |
| Location | `expo-location` with an Android foreground service while a session runs, and `expo-task-manager` | "Recorded by a location foreground service while a session runs" [DID · What the app records] |
| Radio | A local Kotlin module in `modules/telephony`, written with the Expo Modules API; the speed tests run in a second, `modules/speedtest` [0010 · FA-14] | Radio APIs exist only on Android [ARCH · Decision 12] |
| Maps | `@maplibre/maplibre-react-native` on self-hosted tiles | [PLAN · Field app; ARCH · Self-hosted package] |
| Phone facts | `expo-network`, `expo-device`, `expo-application`, `expo-battery`, `expo-localization`, `expo-local-authentication` | Connectivity, model and OS, the app's version, battery saving, locale, the screen-lock check (P90) |
| Notifications | `expo-notifications` | "Notifications · the first visit is assigned" [DID · Permissions] |
| State and data | `zustand`, `axios`, `zod`, `react-hook-form`, the generated contract types | The web's data path, kept (ADR 0004) |
| Copy | `use-intl`, with the web's message format | One message format for both apps (proposed) |
| Styling | NativeWind 5 with Tailwind CSS 4, the web's major version, and the theme from `packages/tokens` (P94) | ADR 0008: "a Tailwind approach for React Native is chosen when Phase 7 is planned" |
| Icons | `lucide-react-native` with `react-native-svg` | The web's icon names |
| Tests | `jest-expo` and `@testing-library/react-native`; Maestro for flows on an emulator (proposed) | Section 9 |
| Builds | EAS Build; development builds with `expo-dev-client` | "The field app builds with EAS Build" [ARCH · Deployment 6]. Expo Go cannot run the sign-in redirect or SQLCipher, so development uses a development build |

Styling follows ADR 0008: Tailwind utilities, through NativeWind, with the web's rules (tokens only, logical utilities, no literals, no inline styles except computed geometry). On 20 Nov 2026 NativeWind 5, which uses Tailwind 4, is a release candidate (`5.0.0-rc.0` with `react-native-css`), while the stable NativeWind 4.2.7 uses Tailwind 3. The choice is checked again when Phase 7 starts (P94). `packages/tokens` feeds the Tailwind theme as it does on the web, and its TypeScript theme object [0007 · F6] serves what classes cannot reach: the map's style, chart geometry and the telephony module's colours.

## 3. Folders

```
apps/field/
├─ app/                    expo-router routes; route files only compose
│  ├─ _layout.tsx          providers, theme, the session guard
│  ├─ sign-in/             K1
│  └─ (app)/               everything after enrolment
├─ features/
│  ├─ enrolment/           K1
│  ├─ visits/              K2, K3
│  ├─ session/             K4, K5, K6
│  ├─ validation/          K7
│  ├─ sync/                K8
│  ├─ settings/            K9
│  └─ field-kit/           K10 to K12 (V2)
├─ components/             the phone kit: Button, ActionBar, ListRow, Reading, Pill, Banner, Sheet, EmptyState…
├─ lib/                    api, db, sync, session, theme, format, permissions, i18n; each with its own mocks/
├─ modules/               telephony/ and speedtest/: the Kotlin modules (Android)
└─ assets/
```

Each feature holds `components/`, `hooks/`, `services/` (a `.mock.ts` and a `.http.ts` per resource; a service backed by the phone itself, such as telephony, location or the speed test, has a `.mock.ts` and a `.device.ts`, proposed), `repositories/` (SQL on the local store), `store/`, `schemas/` and `mocks/`. The sync state that K2, K3, K5 to K8 and the tab bar all read lives in `lib/sync`, with its fixtures in `lib/sync/mocks/sync.fixtures.ts`; `features/sync` holds only K8's own parts. Features never import each other; shared code moves to `components/` or `lib/` [P39]. The phone kit mirrors the web kit's names and variants where a web component exists, so the two apps read alike.

## 4. Routes

The routes are the expo-router paths below; 06b's K rows point here.

| ID | Screen | Route | Guard | Release · flag |
| --- | --- | --- | --- | --- |
| K1 | Sign in and register | `/sign-in`, then `/sign-in/code` and `/sign-in/ready`; `/sign-in/server` for another server (P87); `/update` for an app older than its server | No device token; `/update` for a version below the lowest supported | V1 · `field` |
| K2 | Today | `/(app)/(tabs)/today`, the home tab | Device token | V1 · `field` |
| K8 | Sync queue | `/(app)/(tabs)/sync` | Device token | V1 · `field` |
| K9 | Settings | `/(app)/(tabs)/settings` | Device token | V1 · `field` |
| K3 | Visit | `/(app)/visits/[visitId]` | Device token | V1 · `field` |
| K4 | Radio view | `/(app)/visits/[visitId]/radio` | Device token; on iOS the screen says radio readings need an Android phone [DID · iOS] | V1 · `field` |
| K5 | Run tests | `/(app)/visits/[visitId]/tests` | Device token | V1 · `field` |
| K6 | Test result | `/(app)/visits/[visitId]/sessions/[sessionId]` | Device token | V1 · `field` |
| K7 | Change validation | `/(app)/visits/[visitId]/validation` | Device token; a visit linked to a change | V1 · `field` |
| K10 to K12 | Checklist, photos, azimuth and tilt | `/(app)/visits/[visitId]/checklist`, `/photos`, `/azimuth` | Device token | V2 · `field_kit` |

- **Tabs.** Today, Sync and Settings, at the bottom (inferred from the DID's screen map). Sync carries a count of the items waiting.
- **The guard.** The root layout reads the session from SecureStore and has three outcomes: no device token opens `sign-in`; an app older than the server's lowest supported version opens `/update`, as does any call answering 426 `app-too-old`, which never wipes [0010 · R21; FA-9]; otherwise `(app)` opens. No network is needed to decide [DID · Sign-in "needs a connection once"]. K1's ready step runs before the session store marks the phone enrolled, so the stack changes only when the person opens Today.
- **Links.** A notification opens `cellscribe-field://visits/{visitId}` (inferred). The scheme waits for P93.
- **Flags.** `GET /v1/devices/me` returns the workspace's flags and the person's capabilities (section 5.4). A part whose flag is off is not rendered, as on the web [06 §8].

## 5. Sign-in and enrolment (K1)

### 5.1 What the sources fix

- K1 is "Sign in, then the one-time code that binds the phone to the person; data on the phone is encrypted" [INV · K1]. The inventory's order wins over the DID's "enrol with a one-time code, then single sign-on" [02 · N9].
- Sign-in "needs a connection once" [DID · Field app UX]. Identity is Keycloak with OIDC and SAML, federated to the client's directory [ARCH · Decision 7].
- "Devices register with a one-time code; the device token is bound to the user and the phone; local data is encrypted; revoking the token wipes the app's data" [ARCH · Security "Mobile"].
- The app calls the API directly with that token [ADR 0005 §7]. The API finds the token by its hash only, through `field.device_lookup`, which returns the workspace, the user and the device [0009 · C3; 07b §3].
- The workspace admin issues the code on J16 for a named field engineer; it is shown once [J16 §7]. Enrolling needs `devices.enroll` (field engineer) [07b §4]. `POST /devices` is the source's endpoint [DID · Endpoints].

### 5.2 The flow (approved, P86)

1. **Server.** A SaaS build knows its API address. A self-hosted install is reached through "Use another server" on K1 (P87). The app reads the server's public field settings (5.4), which hold no tenant data, so it knows the sign-in issuer and refuses an app too old for the server. The lowest supported version rises only to a version at least 30 days old [0010 · FA-9].
2. **Sign in.** "Sign in" opens the system browser (Chrome Custom Tabs) at the install's Keycloak sign-in page, through `expo-auth-session`. The request is Authorization Code with PKCE (S256), for a public client with no secret in the app, with `prompt=login` and `max_age=0`, so each enrolment signs in afresh [0010 · K1-Q6]. Company sign-in (`single_sign_on`, V1) and MFA happen on Keycloak's own pages, as on the web. The app never sees a password.
3. **Exchange.** The app exchanges the code for tokens with its PKCE verifier and keeps the access token in memory for the next call only. The field client issues no refresh token (a setting of the Keycloak client, not of the request) and a 10-minute access token; the app drops the Keycloak tokens once the phone is enrolled and ends the browser's Keycloak session [0010 · K1-Q6].
4. **Code.** The person types the one-time code from J16. The app makes the device token itself, 256 random bits from `expo-crypto`, and calls `POST /v1/devices` with the access token as a bearer, an `Idempotency-Key`, and `{ code, device_token, model, os_version, app_version, platform }`. The API refuses an access token whose `auth_time` is older than 10 minutes [0010 · K1-Q6]. It finds the code's workspace by the code's hash through `field.enrolment_code_lookup`: codes carry at least 40 bits, every failure is one problem type, and 5 tries per person per 15 minutes and 10 per address of origin are counted before the lookup [0010 · R8; FA-17]. It then checks that the code is unused and unexpired, was issued there for this person, and that the person holds `devices.enroll` there. It creates `field.device` with the token's hash only, records the enrolment on the workspace's audit chain, and returns the device ID, the workspace's name and the person's name. No answer ever carries the token, so a replayed request stores nothing secret in `core.idempotency` [0010 · FA-8].
5. **Store.** The app first makes a random 256-bit database key with `expo-crypto`, stores it in SecureStore and creates the SQLCipher database, setting the key before any read. It stores the device token last, so a crash leaves either no enrolment or a whole one. The token never goes to SQLite, a log or an error report. Then it downloads the assigned visits, test plans and cell lists; K2 shows the first sync.
6. **Each later call** carries `Authorization: Bearer {device token}` and `X-App-Version`. The API hashes the token, looks it up (C3), checks revocation first, then the token's life, then the version, then the membership and capability on every request, as for a person on the web [07 §5, steps 4 to 6; 0010 · FA-9]. A role change counts from the next call. An expired token answers 401 `device-expired`: the phone keeps its data and re-enrols onto the same device row [0010 · FA-8].
7. **Starting offline.** The guard needs only the token and the database. Nothing expires on the phone, so a week without signal still opens the app.
8. **Revoked.** After J16 revokes the phone, or the person is deactivated (J3) or their membership ends (I2), which revoke their phones in the same transaction [0010 · R20; FA-10], its next call gets 401 with problem type `device-revoked`. The app deletes the database file, its key and the token, then opens K1 with "This phone was removed from {workspace}." Unsynced results go with them, as the source says; J16's O13 body states it.
9. **Access changed.** A 403 or 404 on `GET /v1/devices/me` means the person's role or membership changed; a 404 on one visit means only that the visit was removed or reassigned, and it leaves the list at the next sync. The app keeps its data, stops syncing and says so on K2 and K8 (copy in their specs). A role change revokes nothing [0010 · FA-10].
10. **Sign out.** On K9, "Sign out" revokes the token (`POST /v1/devices/me/sign-out`), then wipes the phone as in step 8. With results still waiting, see P89.

### 5.3 Rules for the token and the phone (approved, P86; FA-8 settled by ADR 0010)

- The device token is opaque, 256 random bits made on the phone, sent as a bearer. The API stores only its SHA-256 hash and looks it up by hash only [0009 · C3]. Unknown, revoked and expired look the same to any other caller, and calls are rate-limited ahead of the lookup [07 §5, step 3].
- One token per device row; one workspace per token. Several workspaces on one phone is P88.
- The token is a plain bearer in Keystore-backed storage, with a server-side life of 180 days from enrolment and 30 days idle, and no rotation; `field.device` reserves a nullable `public_key` for proof of possession later [0010 · R20; FA-8]. Only a revocation, a deactivation or an ended membership wipes the phone. An expiry keeps the data and asks for a new enrolment, so unsynced results are never lost to a clock [0010 · R20, R21].
- The phone must have a screen lock before it enrols (P90), since the Keystore protects nothing on a phone anyone can open.
- Three field cases K1 covers: a managed phone with no browser that can open the sign-in page; a self-hosted server whose certificate comes from a private authority (K1-Q10); and a company network where the phone reaches the server but not the internet, so K1 checks the server itself, not general internet access.
- The Keycloak client for the field app is public: standard flow only, PKCE S256 required, the exact redirect URI, no direct grant, and no secret in the app (inferred, RFC 8252). The realm stays one for every organisation [0007 · B9]; a person's company sign-in is found as on A1 [backlog B25].

### 5.4 What K1 and the app need from the API (inferred)

| Endpoint | Auth | Returns | Used by |
| --- | --- | --- | --- |
| `GET /v1/public/field-config` | none | Server name, sign-in issuer, client ID, lowest supported app version; no tenant data [0010 · FA-9] | K1 steps 1 and 2 |
| `POST /v1/devices` (inferred: the DID's `POST /devices` sits under a workspace, which the phone does not know until its code is checked; settled by ADR 0010, FA-17) | Keycloak access token, `auth_time` within 10 minutes | The device ID and the workspace and person names; never the token | K1 step 4 |
| `GET /v1/devices/me` | device token | The person, the workspace and its zone, capabilities, flags, the speed-test server and its token (HMAC-signed, scoped to device and workspace, 24 hours, renewed on every read [0010 · FA-14]), server time | K2, K5, K9 |
| `POST /v1/devices/me/sign-out` | device token | 204; the token is revoked | K9 |
| `GET /v1/workspaces/{ws}/visits?assigned_to=me&since=` [DID · Endpoints: `GET /visits`] | device token | Assigned visits with their plans, cells and reasons, changed since the cursor | K2, K3 |
| `POST …/sessions`, `…/sessions/{id}/samples`, `…/sessions/{id}/results` [DID · Endpoints] | device token | The session; samples batched and idempotent by sample ID; results | K5, K6, K7, K8 |
| `POST …/visits/{id}/finish` (proposed; no source names it) | device token | The visit, finished | K3 |

## 6. Data path and offline sync

The web's one path [ADR 0004], with a local store in between:
- **While the app is built:** fixtures → mock service → local repository → Zustand store → component.
- **Once the API exists:** FastAPI → Axios → service → local repository → Zustand store → component.

Only services import Axios. Only repositories run SQL. Store actions call services and repositories, and components read stores through selector hooks and never import a service, a repository or a fixture. Moving a feature to the live API changes only which service file it uses.

- **What the phone keeps.** Assigned visits, test plans, the cells and neighbours of their sites, sessions, samples, results, the outbox of items waiting to upload, and a sync log [DID · Stores: "SQLite on each phone"].
- **When it syncs.** At start, when the network returns, when a session ends, on "Sync now" (K8), and every few minutes while the app is open. While the app is closed, sync is best effort through Expo's background task module: network required, at most every 15 minutes, uploads only [0010 · FA-11]. The phone pulls only: V1 has no push [0010 · R22].
- **Uploads.** Sessions, then samples in batches of 200, then results, each session carrying its expected counts. Every item carries a UUIDv7 made on the phone, so a retry never duplicates [DID · Offline and sync]; samples are idempotent by sample ID [DID · Endpoints]. Uploads are resumable [ARCH · Quality targets]: the server acknowledges each batch by its batch ID and count, and an item is "Synced" only when the server's counts match the phone's [0010 · R22; FA-12]. A failed item backs off 30 s, 2 min, 10 min, 30 min, then hourly, with 20 % jitter [0010 · FA-12]. A 4xx other than 401 marks the item failed, with its reason, for K8. A 401 `device-revoked` runs step 8 of 5.2.
- **Downloads.** Visits and plans changed since the last cursor, an opaque cursor the server makes [0010 · FA-12]. The server wins on visit details, and the phone wins on measurements, which are append-only [DID · Offline and sync]. A reassigned visit leaves the phone at the next sync; sessions it recorded still upload and are accepted, never refused because of a reassignment or a re-enrolment [0010 · R23; K13-Q8].
- **Keeping.** Seven days of sessions [ARCH · Quality targets], counted from full acknowledgement [0010 · FA-12]. Synced sessions older than that are pruned. Items not yet synced are never pruned; K8 warns when the phone runs short of space (proposed).
- **Wi-Fi only.** "Upload on Wi-Fi only" sits on K8, as the DID's Sync screen has it, and K9 shows the same switch; the DID's "data saver" is K9's [DID · Screen map].
- **Time.** The phone records UTC; screens show the workspace's zone, named, as the web does [06 §12].
- The sync protocol's values are ADR 0010's (FA-12); their shapes are written into the contract at step 2.5. On the server an arriving session is `receiving`, then `complete` when its counts match [0010 · K13-Q9].

## 7. Telephony, location and tests

- **The module.** `modules/telephony` (Kotlin, Expo Modules API) reads `getAllCellInfo`, the NR and LTE signal strengths and `TelephonyDisplayInfo`, and sends samples to JavaScript as events [DID · What the app records]. It never reads an IMSI, IMEI or phone number [ARCH · Privacy; DID]. From V1 the phone names cells offline from the site upload's optional ECI or NCI, PCI and ARFCN, and samples keep the raw identities (P127) [0010 · K4-Q3]. On iOS it reports "not available", and K4 says radio readings need an Android phone [DID · iOS].
- **Location.** While a session runs, `expo-location` records through a foreground service with its notification. The app asks for precise location when the first session starts and never asks for background location [DID · Permissions; 0010 · K4-Q5]; that the foreground service keeps location while the screen is off is checked on Android 10 in Phase 7 [0010 · K4-Q5].
- **Permissions.** Each one is asked when it is first needed, with the DID's fallbacks: location (sessions cannot run), phone state (some details are skipped), notifications (reminders show in the app only), and camera in V2 [DID · Permissions].
- **Tests.** Download, upload, latency and jitter against the workspace's LibreSpeed server [ARCH · Integrations], run by the Kotlin module `modules/speedtest`, and a web test [INV · K5; PLAN · Field app], whose measure K5 proposes (K5-Q1). The speed-test token from `GET /v1/devices/me` is HMAC-signed, scoped to the device and the workspace, lasts 24 hours and is renewed on every read; the proxy in front of LibreSpeed checks it [0010 · FA-14]. LibreSpeed ships unmodified, so the web test's page, fixed and versioned, sits beside it behind the same token check [ARCH · Licences; 0010 · K5-Q9]. The same server is used before and after a change. Speed tests need a data connection; with none, a test records "No connection" while radio recording carries on.
- **Maps offline.** Each visit's area downloads as one pack file through one signed address: a 2 km radius at zoom 12 to 16, at most 25 MB a visit and 300 MB a phone, pruned 7 days after the visit is synced, so K3's map works without signal [0010 · FA-15]. The tile source and its licence for offline copies are still an input (backlog B37). Without tiles, the map draws its points and sectors on a plain surface.
- **Battery.** Sampling slows when the phone is still or its battery is low, and the session shows the battery cost [DID · Built for the field].
- **Phones.** The minimum Android version is P92; the source recommends a list of tested phone models [PLAN · Risks].

## 8. Look and feel

- **Tokens.** One JSON source, `packages/tokens`, feeds the Tailwind theme that NativeWind reads and the TypeScript theme object [0007 · F6; DID · Design system]. Colours, type sizes, spacing, radii and durations come from them only.
- **Themes.** The phone uses the web's two themes. Daylight is its default, since light is easier to read in sunlight [INV · K9], and K9 switches between them. The phone draws no glass, blur or background image (P91).
- **Type.** 16 px body text on phones [DID · Design system]. Readings are large, with the unit beside each [DID · Built for the field]. Tabular figures throughout.
- **Targets and reach.** 48 dp targets with 8 dp between them; the primary action sits in a bottom bar [INV · K; DID].
- **Status.** The web's status colours and pills: recording, paused, no signal, saved, synced [DID · Built for the field].
- **Motion.** Short and functional, from the web's durations. With the system's reduce-motion setting, there is no movement beyond a fade.
- **Copy.** The web's voice and rules. Strings sit in message files; the app follows the phone's language where a translation exists and is English only for now [MP 4].

### 8.1 React Native layout rules (the user's instruction, 14 Dec 2026)

Every screen and kit component follows these. With NativeWind they are written as classes where a class exists (`flex-1`, `shrink`), and every value comes from the tokens.

1. Wrap every screen in `SafeAreaView` from `react-native-safe-area-context`, never the one from `react-native`.
2. Lay out with flex. No hard-coded pixel widths.
3. A `Text` inside a row (`flexDirection: 'row'`) gets `flex: 1` or `flexShrink: 1`, together with `numberOfLines`, so it never overflows.
4. A screen with a `TextInput` sits in a `KeyboardAvoidingView` around a `ScrollView`, with `keyboardShouldPersistTaps="handled"`.
5. Never nest a `FlatList` inside a `ScrollView`. Put the header content in `ListHeaderComponent` instead.
6. Small icons are `Pressable` with a `hitSlop` that reaches the 48 dp target. Cards carry both the iOS shadow props and Android `elevation`, on a solid `backgroundColor`, with the shadow values taken from the tokens.

## 9. The form of a phone spec

K1 to K12 keep the template's 13 sections, with these differences:
- **§1:** the route is the expo-router path in section 4.
- **§2:** no board exists for the phone. K3, K4, K5 and K6 follow the DID's wireframe, `docs/sources/markdown/media/database-and-interface-design/image4.png`; the others follow the web pattern named, adapted to the phone kit.
- **§4:** layout in dp from the theme: the safe areas, a header, the scrolling body, and the bottom action bar.
- **§5:** phone kit components (section 3); a missing one is flagged as a proposal.
- **§8:** the eleven shared states, with the offline state written for every screen.
- **§10:** compact phones (360 × 640 dp), standard phones (412 × 915), large screens 600 dp and wider (one column, at most 560 wide, centred), landscape, and the system font scale up to 200 %.
- **§11:** what moves, and the reduce-motion version.
- **§12:** TalkBack labels and roles, focus order, live regions (`accessibilityLiveRegion`), 48 dp targets, and contrast in both themes in sunlight.
- **§13:** unit tests (jest-expo and Testing Library), flow tests (Maestro, proposed); test titles carry the screen ID.
- **Scenarios.** Development builds have a scenario menu with the web's scenarios plus offline, slow network, revoked and access changed [06 §7].

## 10. Build and release

- EAS Build profiles: development (with `expo-dev-client`), preview (the internal testing track) and production (managed Google Play, as a private app for enterprise clients) [ARCH · Deployment 6].
- The app's package name and link scheme wait for the company's domain (P93).
- Updates come through the store, or the install's own download page; V1 has no over-the-air updates, since an air-gapped install cannot reach an update server [ARCH · Air-gapped mode; 0010 · R22; FA-13].
- The licence notices for React Native and Expo ship with the app [ARCH · Licences].
- White-label branding of the field app is V2 [PLAN · Commercial; 02 · I11].

## 11. Open points

**Approved by the user on 20 Nov 2026 (02b §4):**
- **P86:** the sign-in and enrolment flow of section 5.
- **P87 (FA-1):** "Use another server" on K1 takes a self-hosted install's address and reads its public field settings.
- **P88 (FA-2):** one workspace per phone in V1; enrolling in another replaces it, after syncing.
- **P89 (FA-3):** signing out waits until every result has synced, with "Sync now"; a phone that can never sync is removed on J16.
- **P90 (FA-4):** K1 refuses to enrol a phone with no screen lock, and says why.
- **P91 (FA-5):** Daylight by default, no glass, blur or background image, and Midnight in K9 (deviation D6).
- **P92 (FA-6):** Android 10 at least.
- **P93 (FA-7):** the placeholder `cellscribe-field` stays until the company's domain is named.
- **P94 (FA-16):** NativeWind 5 on Tailwind 4 if it is stable when Phase 7 starts, NativeWind 4 if not (ADR 0008).

**Settled by ADR 0010 (accepted 20 Nov 2026):**
- **FA-8 · ADR 0010:** a plain bearer in Keystore-backed storage, 180 days from enrolment and 30 idle, no rotation; expiry answers `device-expired`, keeps the data and re-enrols onto the same row; `public_key` reserved (5.3).
- **FA-9 · ADR 0010:** the public field settings hold no tenant data; `X-App-Version` on every call; an older app gets 426 `app-too-old` with `min_app_version`, never a wipe; the floor rises only to a version at least 30 days old (5.2).
- **FA-10 · ADR 0010:** deactivation revokes the person's phones in the organisation, an ended membership those in the workspace, in the same transaction; a role change revokes nothing; J3 and I2 list the phones with their last sync (5.2).
- **FA-11 · ADR 0010:** background uploads are best effort, network required, at most every 15 minutes (6).
- **FA-12 · ADR 0010:** opaque cursors; sample batches of 200 acknowledged by batch ID and count; order session, samples, results; "Synced" only when counts match; backoff 30 s to hourly with 20 % jitter; the 7-day prune from full acknowledgement (6).
- **FA-13 · ADR 0010:** no over-the-air updates in V1; the store or the install's download page (10).
- **FA-14 · ADR 0010:** the speed-test token is HMAC-signed, scoped to device and workspace, 24 hours, renewed on every read, checked by LibreSpeed's proxy; tests run in `modules/speedtest` (7).
- **FA-15 · ADR 0010:** one pack per visit area, 2 km at zoom 12 to 16, 25 MB a visit and 300 MB a phone, pruned 7 days after sync; the tile licence waits (B37) (7).
- **FA-17 · ADR 0010:** a `cs_definer` lookup by the code's hash, one problem type, 5 tries per person per 15 minutes and 10 per address, codes of at least 40 bits (5.2).
- **K1-Q6 · ADR 0010:** no refresh token, a 10-minute access token, `prompt=login` with `max_age=0`; `POST /v1/devices` refuses an `auth_time` older than 10 minutes; the browser session ends after enrolment (5.2).

**Waiting for inputs, not decisions:** the tile source's licence (B37) and private certificate authorities for self-hosted servers (K1-Q10, B39).
