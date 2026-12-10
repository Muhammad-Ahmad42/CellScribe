# K1 · Sign in and register

Step 1C, group K · 20 Nov 2026. A phone spec in the form of 06c §9. Sources in brackets use the tags of 02 and 06c; **confirmed**, **inferred**, **proposed** and **decision** mean what they mean in 02. The user approved the sign-in flow and FA-1 to FA-7 and FA-16 as P86 to P94 on 20 Nov 2026 (02b §4), and this spec follows them; the architect's FA points stay open in 06c §11.

## 1. Identity

| | |
| --- | --- |
| ID and name | K1 · Sign in and register [INV · K1] |
| Route | expo-router, outside `(app)`: `/sign-in` (the start), `/sign-in/server` (another server, P87) and `/sign-in/code` (the one-time code) [06c §4]. **Proposed** here, since 06c §4's guard has no place for them: `/sign-in/ready` (the phone is set up) and `/update` (an enrolled app too old for its server) |
| Release | V1, flag `field` [06b · K1; 06c §4]. Android in V1; the iOS app (V2) uses the same flow [INV · K]. The flag is the workspace's, and a phone learns it only once enrolled, so K1 itself is never hidden (inferred) |
| Label | **Confirmed:** sign in, then the one-time code that binds the phone to the person; data on the phone is encrypted [INV · K1]. Sign-in needs a connection once [DID · Field app UX]. A device token bound to the user and the phone; a revoke wipes the app's data [ARCH · Security "Mobile"]. The inventory's order wins [02 · N9]. The flow is 06c §5's, approved (P86); the token rules and the endpoints are 06c §5's, **proposed** or **inferred**; each part below carries its own label |
| Can see it | Anyone with the app and no device token [06c §4]. `/update`: an enrolled phone whose app is below the server's lowest version |
| Can act on it | Sign in: anyone with an account on the server's Keycloak. Enrol: `devices.enroll`, the field engineer only [07b §4], checked by the API with the code [06c §5.2 step 4]. Other roles can sign in, then meet "Only field engineers can enrol a phone" (section 8) |

## 2. Reference

No board exists for the phone [06c §9]. K1 follows "Sign-in and setup · A1 Sign in" [patterns · A1], moved to the phone kit: A1's logo head, one title, one line and a banner slot, with the action in the bottom action bar in place of a card. The copy keeps A1's and A7's voice. The pages that ask for a password are Keycloak's, in the system browser, in A1's and A7's Keycloak theme [A1 §3; A7 §3]: the app draws no password field and never sees one [06c §5.2 step 2].

## 3. Purpose, entry points and exits

Bind this phone to one field engineer in one workspace, once, so that it then works for a week without signal [INV · K1; DID · Field app UX; ARCH · Quality targets].

**The flow** (06c §5.2, approved, P86; the numbers are used below):
1. **Server.** A SaaS build knows its server; "Use another server" takes a self-hosted address (P87). K1 reads `GET /v1/public/field-config` there: the server name, the Keycloak issuer, the client ID and the lowest supported app version.
2. **Screen lock.** On "Sign in", K1 checks that the phone has a PIN, pattern or password (P90), so nobody signs in for nothing.
3. **Sign in.** The system browser (Chrome Custom Tabs) opens Keycloak's sign-in page through `expo-auth-session`: Authorization Code with PKCE (S256), a public client, `prompt=login` with `max_age=0` (ADR 0010 · K1-Q6), so a shared phone never signs in as the last person and the sign-in is fresh. The client uses no refresh tokens and the access token lives 10 minutes. Company sign-in (V1, `single_sign_on`) and MFA happen there [06c §5.2 step 2].
4. **Exchange.** The redirect brings the code back; the app exchanges it with its verifier and keeps the access token in memory only [06c §5.2 step 3].
5. **Code.** The person enters the code issued on J16. The phone makes the device token (256 random bits, `expo-crypto`) and sends it in the body of `POST /v1/devices`; the answer never carries it [06c §5.2 step 4; P86]. The API refuses a sign-in whose `auth_time` is older than 10 minutes (ADR 0010 · K1-Q6). After enrolment the app ends the browser's Keycloak session (end-session). The token is a plain bearer kept in Keystore-backed storage, valid 180 days and idle for at most 30, with no rotation (FA-8). The path is **inferred** (FA-17), not a source endpoint; the workspace comes from the code, through a `cs_definer` lookup by the code's hash.
6. **Set up.** The database key, then the SQLCipher database, then the device token in SecureStore, then `GET /v1/devices/me` [06c §5.2 step 5]. Storing the token last makes "a token exists" mean "set-up finished", so a crash part-way never leaves a half-enrolled phone.
7. **Ready.** `/sign-in/ready` shows what was set up; "Open today" opens K2, which runs the first download of visits, test plans and cells with its own steps and copy [06c §5.2 step 5; K2 §8 "First download"].

- **Entry points.** First launch. The guard, when SecureStore holds no device token [06c §4]. A 401 with problem type `device-revoked` on any device call, after the wipe [06c §5.2 step 8]; revocation, deactivation of the person and an ended membership all answer it, because the API revokes the phone in the same transaction (FA-10). A 401 `device-expired` on any device call: no wipe, and K1 re-enrols onto the same device row (FA-8). K9's "Sign out", after the wipe [06c §5.2 step 10]. `/update`: the guard, for an enrolled app below the lowest version, or after a 426 `app-too-old` on any device call (FA-9).
- **Exits.** K2 through "Open today". The system browser and back. Android's security settings and back. Google Play.
- **Leftovers** (inferred). When K1 opens with no token but with a database file or a key left by a cut-short wipe or set-up, it deletes them first, so no token always means a clean phone.
- **The guard and the ready step** (inferred). `Stack.Protected` swaps the stack as soon as the session changes, so the session store stays at `notEnrolled` until "Open today" and the enrolment store holds the ready step. After a restart, the token and the database are there and the guard opens K2.
- **Flag off** (inferred). A code from a workspace whose `field` flag is off is answered like an unknown code [07 §5 step 7].

## 4. Layout

One frame for every step, in dp from the theme [06c §8, §9; 05 §4.1, §5]:

| Region | Rule |
| --- | --- |
| Safe areas | Drawn edge to edge; content and the bar keep the status-bar, cut-out and gesture insets |
| Body | Scrolls. Inline padding 16 (`--spacing-4`), top 32 (`--spacing-8`); one column, at most 560 wide, centred |
| Head | Logo `lg` (48); 16 under it the title in `text-page-title` (20/28); 4 under that the line in `text-body-mobile` (16/24), Mist. Start-aligned (inferred: A1 centres inside a card; a phone reads from the top) |
| Banner slot | 16 under the head; one Banner at a time, the most serious first |
| Step body | 24 under the head or the banner; fields and rows 16 apart |
| Bottom action bar | `ActionBar` (proposed in K4 §5), pinned above the bottom inset and above the keyboard; padding 16; the primary Button full width and 48 high (`--spacing-target-field`); a second Button above it, 8 apart. It never scrolls away |

- **`/sign-in`:** head; banner slot; the server row (ListRow "Server", the server name, the host in Mist under it), only for another server; then the offline note in Mist `text-meta`. Bar: tertiary "Use another server", primary "Sign in".
- **`/sign-in/server`:** `PageHeader` (phone form, with back), as K3 has it; the head without the logo; Field "Server address". Bar: tertiary "Use the default server" (only in a build that has one), primary "Connect".
- **`/sign-in/code`:** the head without the logo; the "Signed in as" ListRow with a tertiary "Use another account" at its end; banner slot; Field "One-time code". Bar: primary "Enrol this phone".
- **`/sign-in/ready`:** the head; two ListRows, each with a status Pill at its end; a Mist line. Bar: primary "Open today".
- **Full-step states** (no screen lock, not a field engineer, too old, `/update`): the head and its lines only, with their buttons in the bar.

## 5. Components

- **Phone kit** [06c §3]: Logo, `PageHeader` (phone form, with back), Button (primary, secondary, tertiary; loading; disabled with a reason), Banner (info, warning, critical; an optional action), Field, Input, ListRow (value; a trailing Pill or Button), Pill (success, neutral). Logo, Field and Input mirror the web kit's names; 06c §3 covers them only with its "…". `ActionBar` is K4's proposal [K4 §5].
- **Proposed** (one variant):

| Name | Purpose | Variants | Extends |
| --- | --- | --- | --- |
| `Input` `code` | The one-time code: the mono family at the `text-page-title` size, upper case, no autocorrect or suggestions, regrouped as typed | — | Inputs board; the web Input |

- **Feature parts** (`features/enrolment/components/`, inferred): `enrolment-head` (Logo, title and line: the phone's form of A1's card head), `server-row`, `server-form`, `signed-in-row`, `code-form`, `screen-lock-step`, `update-step`, `ready-list`. Hooks `use-enrolment-step`, `use-server`. Store `enrolment-store`. Services, each a `.mock.ts` and a `.http.ts`: `field-config-service`, `browser-sign-in` (`expo-auth-session`), `enrolment-service`. Schemas: `field-config`, `code`, `enrolment`. Copy namespace `enrolment`.
- **Lib** (inferred, so features stay apart [06c §3]): `lib/session` (the device session store; the vault, the only file that imports `expo-secure-store`; the wipe); `lib/db` (creates, opens and deletes the SQLCipher database); `lib/device` (model, OS, app version, screen lock and network, each with a mock for the scenario menu).

## 6. Data

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Server address | URL, `https` | — | the host, in Mist | the build's default (its variable named in `env.example`), or typed; kept in the vault with the settings below (inferred) | `features/enrolment/mocks/field-config.fixtures.ts` · `fieldConfigFixtures.saas` (`https://api.example.com`), `.selfHosted` (`https://cellscribe.operator.example`) |
| Server name | string | — | as sent | `GET /v1/public/field-config` → `server_name` (inferred [06c §5.4]; FA-9) | `.saas` "CellScribe"; `.selfHosted` "North operator CellScribe" |
| Issuer, client ID | URL, string | — | never shown | the same → `issuer`, `client_id`; Keycloak's endpoints from `{issuer}/.well-known/openid-configuration` (`useAutoDiscovery`) | `.saas`, `.selfHosted`; `.notCellScribe` (a 200 that fails the schema) |
| Lowest app version | semver | — | "1.3.0" | the same → `min_app_version`; the field settings hold no tenant data. Once enrolled, `GET /v1/devices/me` → `min_app_version`, and any device call answers 426 `app-too-old` with `min_app_version`; the phone sends `X-App-Version` on every call. The floor rises only to a version at least 30 days old (FA-9) | `.tooOld` (`1.3.0`, above the phone's 1.2.0) |
| App version | semver | — | "1.2.0" | the build (`expo-application` or `expo-constants`, chosen in Phase 7) | `lib/device/mocks/phone.fixtures.ts` · `phoneFixtures.pixel8` |
| Model, OS version, platform | strings | — | "Pixel 8", "14", `android` | `expo-device` (`modelName`, `osVersion`), `Platform.OS`; sent in the enrolment body [04b `field.device`] | `phoneFixtures.pixel8` |
| Screen lock | enum `none`, `secret`, `biometric_weak`, `biometric_strong` | — | only `none` blocks | `expo-local-authentication` · `getEnrolledLevelAsync()` (P90) | `.pixel8` (`secret`); `.noScreenLock` |
| Network | boolean `isConnected` | — | — | `expo-network`. Only `isConnected === false` is offline: `isInternetReachable` is false on a company network with no internet, where a self-hosted server still answers (inferred) | `phoneFixtures.offline` |
| Browser result | enum `success`, `cancel`, `dismiss`, `locked`, `error`, with the OAuth `error` code | — | section 8 | `promptAsync()` of `useAuthRequest` [06c §2] | `features/enrolment/mocks/browser-sign-in.fixtures.ts` · `browserSignInFixtures.hamza`, `.cancelled`, `.accessDenied`, `.serviceDown`, `.misconfigured`, `.codeExpired`, `.noBrowser` |
| Signed-in name | string | — | "Hamza Qureshi" | the ID token's `name` claim, else `preferred_username`; display only, never trusted (inferred) | `.hamza`; `.muhammad` ("Muhammad Aziz", an engineer: A1's persona) |
| Access token | JWT | — | never shown, stored or logged | the token endpoint; memory only; dropped after enrolment, on "Use another account" and when the process ends [06c §5.2 step 3] | `.hamza` · `"fake-access-token-for-tests"` |
| One-time code | string | characters | **Proposed** (J16-Q1): 8 characters of Crockford base 32 (digits and letters without I, L, O and U), which is 40 bits, the least ADR 0010 allows (FA-17); shown in two groups of four, "XXXX-XXXX". Entry ignores case, spaces and dashes, reads I and L as 1 and O as 0, and regroups as typed | `POST /v1/devices` → `code` [DID · Endpoints; 06c §5.2 step 4] | `features/enrolment/mocks/device-code.fixtures.ts` · `deviceCodeFixtures`, every value a fake labelled so: `.valid` "FAKE-2026" (Hamza's, North region), `.notAccepted` "FAKE-0000", `.otherPerson` "FAKE-7777", `.malformed` "FAKE-12", `.pasted` " fake 2026 " |
| Device token | 256 random bits | — | made on the phone; goes to the vault only (stored last), never to SQLite, a store, a log or an error report | `expo-crypto` · `getRandomBytesAsync(32)`; sent once in the body of `POST /v1/devices` as `device_token`; the API keeps its hash [06c §5.2 steps 4 and 5] | the mock of `expo-crypto` returns `"fake-device-token-for-tests"` |
| Enrolment answer | object | — | names and ID only; it carries no token | `POST /v1/devices` (**inferred**, FA-17) → `device_id`, `workspace.name`, `user.display_name` [06c §5.4] | `features/enrolment/mocks/enrolment.fixtures.ts` · `enrolmentFixtures.hamzaPixel8` (no token field) |
| Device session | object | — | names, role, zone | `GET /v1/devices/me`, device token [06c §5.4] | `lib/session/mocks/device-session.fixtures.ts` · `deviceSessionFixtures.notEnrolled`, `.enrolled`, `.revoked`, `.expired`, `.tooOld`; `.accessChanged` never opens K1 |
| Database key | 256 random bits | — | hex; the vault only | `expo-crypto` · `getRandomBytesAsync(32)`; set on the SQLCipher database before any read [06c §5.2 step 5] | the mock database in tests |
| Removal notice | workspace name, count | results | section 8 | written by the wipe; kept in the vault until the next sign-in (proposed, K1-Q9) | `deviceSessionFixtures.revoked` (North region, 2 results) |
| Wait | integer | seconds | "45 seconds", "5 minutes" | `Retry-After` on a 429 [DID · Conventions] | `apps/field/lib/mock/problem.fixtures.ts` · `problemFixtures.rateLimited` (60) |
| Problem | `AppError` | — | section 8; `trace_id` as "Reference {traceId}" when it is 32 hexadecimal characters, as A7 | problem+json [07 §5 step 8] | `problemFixtures.deviceCodeInvalid`, `.deviceCodeOtherPerson` (both 422 on `code`), `.enrolNotAllowed` (403), `.signInExpired` (401 on the Keycloak bearer), `.signInTooOld` (401, `auth_time` older than 10 minutes), `.deviceRevoked` (401), `.deviceExpired` (401), `.appTooOld` (426), `.timeout`, `.serverError` (503), as K2 names them; `.rateLimited` is K2's too. The K1 additions (`.deviceCodeInvalid`, `.deviceCodeOtherPerson`, `.enrolNotAllowed`, `.signInExpired`, `.signInTooOld`, `.deviceExpired`, `.appTooOld`) are **proposed**; `device-expired` and `app-too-old` are named by ADR 0010 |
| Clock | instant | — | times in the workspace zone, named | the phone | `lib/mock/clock.fixtures.ts` · `clockFixtures.referenceMorning` (18 Nov 2026, 08:40, Asia/Riyadh) |

Data path [06c §6]: fixtures → mock service → local repository → Zustand store → component. K1 has no database until step 6, so its repository is the vault in `lib/session`. Only services call Axios or `expo-auth-session`; components read the enrolment and session stores through hooks.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Read the server | K1 opens; "Try again" | `GET {server}/v1/public/field-config`, checked with Zod, kept with the address (inferred). Below `min_app_version`: the too-old state | anyone | none | "Sign in" enables | Offline, unreachable, too old (section 8) |
| Use another server | tertiary on the start | opens `/sign-in/server` | anyone | none | — | — |
| Connect | primary on `/sign-in/server`, or the keyboard's Go | trims, adds `https://` to a bare host, refuses `http://`, reads the field settings there; then back to the start with the server row | anyone | none | the server row; announcement "Server set: {serverName}" | messages under the field (section 8) |
| Use the default server | tertiary on `/sign-in/server` | forgets the typed server; reads the build's | anyone | none | the start, without the server row | as "Read the server" |
| Sign in | primary on the start | (1) the screen-lock check; (2) the network check; (3) discovery; (4) `promptAsync()` opens the system browser at the authorization endpoint: response type `code`, PKCE S256 (`usePKCE`, the default), scopes `openid profile`, no `offline_access`, `prompt=login` and `max_age=0`, a redirect URI on the app's scheme (P93) at a path the router ignores, so it never shows "unmatched route" (inferred; a redirect route or `+native-intent`, checked in Phase 7); (5) on `success`, `exchangeCodeAsync` with the verifier | anyone | none | `/sign-in/code` opens | section 8, start step |
| Use another account | tertiary on the signed-in row, and in two banners | drops the access token and the name, then "Sign in" again with `prompt=login`; a typed code is kept | anyone | none | the browser opens | as "Sign in" |
| Enrol this phone | primary on `/sign-in/code`, or the keyboard's Done | checks the code's form; the screen-lock check again; makes the device token once per attempt and keeps it in memory; `POST /v1/devices` (**inferred**, FA-17) with `Authorization: Bearer {access token}`, an `Idempotency-Key` made once per code and reused on its retries [06 §6.4], and `{ code, device_token, model, os_version, app_version, platform }`. A retry resends the same token, so the replayed request stores nothing secret | `devices.enroll`, checked by the API [07b §4] | none | the set-up step | section 8, code step |
| Sign in again | primary after a 401 on the enrolment | "Sign in" with the code kept; after the exchange the enrolment is sent at once, with the same key | anyone | none | the set-up step | as both |
| Set up the phone | a 201 from the enrolment | (1) the database key from `expo-crypto`, to the vault; (2) `lib/db` creates the SQLCipher database, key set first; (3) the device token, made earlier and held in memory, to the vault last; (4) `GET /v1/devices/me` with the token, cached; if it fails, the phone is still set up and the next sync reads it. Steps 1 to 3 retry once by themselves | the enrolled person | none | `/sign-in/ready` | "Couldn't set up this phone" with "Try again", which reruns from the failed step with the token still in memory. If set-up never finishes, the app sends `POST /v1/devices/me/sign-out` with that token before forgetting it, so J16 lists no phone that never worked (inferred) |
| Open security settings | primary, no screen lock | `Linking.sendIntent("android.settings.SECURITY_SETTINGS")`, React Native's own (no new package) | anyone | none | — | if Android refuses, the line "Open Settings, then Security, and set a screen lock." |
| Check again | secondary, no screen lock; also by itself when the app returns to the front (`AppState` `active`) | reruns the check, then continues the step that asked | anyone | none | that step continues | the state stays; announcement "Still no screen lock" |
| Open Google Play | primary, too old | `Linking.openURL` to the app's Play page (package name P93) | anyone | none | — | the line "Couldn't open Google Play. Ask your admin for the update." |
| Open today | primary on the ready step | the session store moves to `enrolled`; the guard opens K2, which finds no download cursor and runs the first download [06c §5.2 step 5; K2 §8] | the enrolled person | none | K2 opens on "Getting your visits" | — |
| Paste the code | long press, or the keyboard's clipboard | normalised as in section 6 | anyone | none | the grouped code | the validation messages |
| Clear the removal notice | "Sign in" on a start that shows it | deletes the notice from the vault (proposed, K1-Q9) | anyone | none | — | — |

**The wipe** (`lib/session`, shared with K9 and every device call; inferred from 06c §5.2 step 8): only a 401 whose problem type is `device-revoked` wipes; any other 401 counts as unavailable, so a proxy's error never deletes results. `device-expired` (401) and `app-too-old` (426) never wipe (ADR 0010 · FA-8, FA-9). Order: write the removal notice, delete the token, close and delete the database, delete its key, empty the stores, open K1.

## 8. States

| State | When | Exact copy |
| --- | --- | --- |
| Default | `/sign-in`, the field settings read; `deviceSessionFixtures.notEnrolled` | Title "Sign in to CellScribe". Line "Sign in, then enter the one-time code from your workspace admin." Server row, for another server only: "Server", "{serverName}", "{host}". Note "Signing in needs a connection once. After that, the app works without signal." Buttons "Use another server", "Sign in" |
| Loading | the field settings are being read; scenario slow | "Sign in" in its loading form; announcement "Checking the server" |
| Offline | `isConnected` false; `phoneFixtures.offline` | Warning Banner: "**You're offline.** Signing in needs a connection once. Connect to Wi-Fi or mobile data." "Sign in" disabled, reason "Needs a connection". The settings are read again when the network returns |
| Server unreachable | time-out, DNS, TLS or 5xx on the field settings, the discovery or the exchange; scenario error | Critical Banner: "**Couldn't reach {serverName}.** Check your connection. If the server is on your company network, join it first, on Wi-Fi or VPN." Action "Try again". "Reference {traceId}" when the answer has one |
| No browser | no browser on the phone can open sign-in; `.noBrowser` | Critical Banner: "**No browser can open sign-in.** CellScribe signs you in through a browser such as Chrome. Ask your admin to allow one on this phone." |
| Opening sign-in | after "Sign in", until the browser shows | "Sign in" in its loading form; announcement "Opening sign-in" |
| Finishing sign-in | back from the browser, the exchange running | "Sign in" in its loading form; announcement "Finishing sign-in" |
| Cancelled | `cancel` or `dismiss`: the browser was closed or left from the app switcher; also after Keycloak's own A7 page (a disabled or locked account), which only the person can close; `.cancelled` | Info Banner: "**Sign-in was cancelled.** Sign in again when you're ready." |
| Refused | `error=access_denied`; `.accessDenied` | Critical Banner: "**Sign-in didn't work.** The sign-in service didn't let you in. Try again, or ask your admin to check your access." "Reference access_denied" |
| Sign-in service problem | `temporarily_unavailable`, `server_error`; `.serviceDown` | Critical Banner: "**The sign-in service had a problem.** Try again in a moment." "Reference {error}" |
| Sign-in set-up problem | `invalid_request`, `unauthorized_client`, `invalid_scope`, `unsupported_response_type`, `invalid_client`, or a `state` that doesn't match; `.misconfigured` | Critical Banner: "**This app can't sign in to {serverName} yet.** Ask your admin to check the field app's sign-in settings." "Reference {error}". Only codes from this fixed list are shown; `error_description` never is, as A7 shows no text from a URL |
| Sign-in took too long | `invalid_grant` on the exchange; `.codeExpired` | Info Banner: "**Sign-in took too long.** Sign in again." |
| No screen lock | `getEnrolledLevelAsync()` is `none` on "Sign in" or "Enrol this phone"; `phoneFixtures.noScreenLock` | Title "Set a screen lock first". Line "This phone will hold workspace data, so it needs a PIN, pattern or password before it can enrol." Buttons "Check again", "Open security settings" |
| Too old | the app is below `min_app_version`, or a device call answers 426 `app-too-old`; `fieldConfigFixtures.tooOld` | Title "Update CellScribe to continue". Line "{serverName} needs version {minVersion} or later. This phone has {appVersion}." Mist "If you can't find the update, ask your admin." Button "Open Google Play" |
| Removed | after a wipe for `device-revoked`; `deviceSessionFixtures.revoked` | Warning Banner on the start: "**This phone was removed from {workspaceName}.** Its CellScribe data was deleted. To use it again, sign in and enter a new code from your admin." With a count above 0, a second line: "{count, plural, one {# result that hadn't synced was} other {# results that hadn't synced were}} deleted with it." |
| Signed out | after K9's "Sign out" | Info Banner: "**You signed out.** CellScribe's data was deleted from this phone." |
| Server: default | `/sign-in/server` | Title "Use another server". Line "For a CellScribe server your company runs. Your admin can tell you its address." Label "Server address"; placeholder "cellscribe.company.com"; help "The address your admin gave you." Buttons "Use the default server", "Connect" |
| Server: checking | the read runs | "Connect" in its loading form; announcement "Checking {host}" |
| Server: validation | on "Connect" | Under the field: "Enter the server's address."; "Use an address that starts with https."; "Enter an address like cellscribe.company.com." |
| Server: not CellScribe | a 404, or an answer that fails the schema; `.notCellScribe` | Under the field: "Couldn't find a CellScribe server at this address." |
| Server: unreachable | time-out, DNS, or the connection refused | Under the field: "Couldn't reach this address. Check it, and your Wi-Fi or VPN." |
| Server: certificate | the TLS check fails | Under the field: "This phone doesn't trust this server's certificate. Ask your admin." (K1-Q10) |
| Code: default | after the exchange | Title "Enter your one-time code". Line "Your workspace admin gave you this code. It links this phone to you and works once." Row "Signed in as {name}" with "Use another account". Label "One-time code"; help "8 letters and numbers. Type or paste it." Button "Enrol this phone" |
| Code: validation | on "Enrol this phone" | Under the field: "Enter the code from your admin."; "Codes have 8 letters and numbers. Check what you typed." |
| Enrolling | the request runs; scenario slow | "Enrol this phone" in its loading form; the field read only; announcement "Enrolling this phone" |
| Code not accepted | 422 `device-code-invalid`: unknown, used and expired give one answer [06c §5.3]; `deviceCodeFixtures.notAccepted` | Under the field: "That code didn't work. Check it, or ask your admin for a new one." The code stays, selected |
| Another person's code | 422 `device-code-other-person`; `.otherPerson` | Warning Banner: "**This code is for someone else.** You're signed in as {name}. Sign in as the person it was issued to, or ask your admin for a code in your name." Action "Use another account" |
| Not a field engineer (no permission) | 403 `enrol-not-allowed`; `browserSignInFixtures.muhammad` with `.valid`; scenario no permission | Title "Only field engineers can enrol a phone". Line "You're signed in as {name}, and your role can't use the field app. Use CellScribe on the web, or ask your workspace admin about your role." Button "Use another account" |
| Too many tries | 429 after 5 tries per person in 15 minutes, or 10 per address of origin (FA-17); `problemFixtures.rateLimited` | Warning Banner: "**Too many tries.** Try again in {wait}." "Enrol this phone" disabled, reason "Try again in {wait}"; when the wait ends, announcement "You can try the code again" |
| Sign-in too old | `POST /v1/devices` refuses an `auth_time` older than 10 minutes; `problemFixtures.signInTooOld` | Info Banner: "**Sign in again to enrol.** For safety, enrolling needs a sign-in from the last 10 minutes. Your code is kept." The primary becomes "Sign in again" |
| Device expired | 401 `device-expired` on a device call (180 days, or 30 days idle); `deviceSessionFixtures.expired` | Title "Sign in again to keep using this phone". Line "This phone's sign-in expired. Your results stay on this phone and sync once you enrol again." Button "Sign in". The next enrolment goes onto the same device row; nothing is deleted |
| Sign-in timed out | 401 on the enrolment; `problemFixtures.signInExpired` | Info Banner: "**Your sign-in timed out.** Sign in again to enrol. Your code is kept." The primary becomes "Sign in again" |
| Code: offline | `isConnected` false | Warning Banner: "**You're offline.** Enrolling needs a connection once. Your code is kept." Primary disabled, reason "Needs a connection" |
| Code: unreachable | time-out or 5xx; `.timeout`, `.serverError` | Critical Banner: "**Couldn't reach {serverName}.** Your code is kept. Try again." "Reference {traceId}". "Enrol this phone" retries with the same key, so a lost answer never enrols twice |
| Setting up | after a 201 | Title "Setting up this phone". Line "Encrypting the data on this phone." The bar's button busy; announcement "Setting up this phone" |
| Set-up failed | a set-up step fails twice | Critical Banner: "**Couldn't set up this phone.** CellScribe couldn't write to the phone's storage. Make some space, then try again." Button "Try again" |
| Success: ready | set-up done; `enrolmentFixtures.hamzaPixel8` | Title "This phone is ready". Line "Enrolled to {workspaceName} for {name}." Rows: "Enrolled to {workspaceName}", success Pill "Done"; "Data on this phone", success Pill "Encrypted". Mist "Your visits download on the next screen. Keep a connection until they finish." Button "Open today" |
| Too old, enrolled | `/update`; `deviceSessionFixtures.tooOld` | As "Too old", with the line "Your results stay on this phone and sync after the update." under the first. Sync waits; nothing is deleted |

Do not apply: Empty, Partial data, Not enough data, Stale and Waiting for approval. K1 holds no workspace data until the ready step.

## 9. Overlays and emails

- No overlay. The system browser shows Keycloak's pages; it is not an overlay. The scenario menu of development builds lists K1's states [06c §9].
- No email. The enrolment is written to the workspace's audit chain [06c §5.2 step 4], so J14 shows it, and J16 lists the phone. M10's silent-device alert starts from the enrolled phone [INV · M10].

## 10. Responsive behaviour

| Size | Behaviour |
| --- | --- |
| Compact phone, 360 × 640 dp | With the keyboard closed, the code step's head, banner and field show above the bar without scrolling. With it open, the body scrolls and the field stays in view above the bar |
| Standard phone, 412 × 915 | As section 4 |
| Large screen, 600 dp and wider | One column, at most 560 wide, centred; the bar's buttons take the column's width |
| Landscape | The body scrolls behind the pinned bar; below 480 dp of height the logo is hidden (proposed), so the field stays in view with the keyboard open |
| Font scale up to 200 % | Text wraps and never truncates; the code input grows in height; two buttons in the bar stack, the primary at the bottom; the server row's host wraps under its name |

## 11. Motion

- Steps move with the native stack's default Android transition. With the system's reduce-motion setting (`AccessibilityInfo.isReduceMotionEnabled()` and its change event), they fade, and nothing moves beyond a fade [06c §8].
- Banners fade in over `--dur-menu` (160 ms). The ready step's Pills appear without motion.
- A busy button spins its icon; with reduce motion the icon stays still and the announcement carries the state.
- The bar rises with the keyboard, and the browser opens with Custom Tabs' animation: both are the system's.

## 12. Accessibility

- **Headings and focus.** Each step's title has `accessibilityRole="header"`. On arrival, and on the return from the browser, focus moves to it (`AccessibilityInfo.setAccessibilityFocus`), so TalkBack starts at the top.
- **Order.** Back (when present), title, line, banner and its action, the step's rows and fields, then the bar's buttons as drawn, the second above the primary. The bar comes after the body in the tree.
- **Live regions.** Status lines are spoken with `AccessibilityInfo.announceForAccessibility`: "Checking the server", "Opening sign-in", "Enrolling this phone", "Setting up this phone". Critical and warning Banners carry `accessibilityRole="alert"` and `accessibilityLiveRegion="assertive"`; info Banners and the ready Pills `polite`.
- **The code field.** Its visible label "One-time code" is its `accessibilityLabel`, and its help is its `accessibilityHint`. `autoCapitalize="characters"`, `autoCorrect={false}`, `spellCheck={false}`, `autoComplete="off"`, `importantForAutofill="no"`, and `keyboardType="visible-password"` on Android (letters and digits, no suggestions); never `secureTextEntry`, since the person checks what they typed. Paste works from the long-press menu and the keyboard's clipboard. Regrouping never moves the cursor except over the inserted dash. An error is added to the hint and announced once. TalkBack reads the value as typed, and its reading controls step through it character by character. No timer clears the entry; a 429 wait is shown, not enforced by clearing.
- **The server field.** Label "Server address"; `keyboardType="url"`, `autoCapitalize="none"`, `autoCorrect={false}`.
- **Disabled buttons** stay focusable, are read as disabled, and give their reason as the hint.
- **Targets.** Every control is at least 48 dp, with 8 between targets; tertiary Buttons reach 48 through `hitSlop`.
- **Sunlight.** Daylight is the default [INV · K9; P91]; AA contrast in both themes, Mist text included; every status is an icon and a word, never colour alone.
- Font scaling stays on up to 200 % (section 10). Keycloak's pages keep A1's and A7's accessibility [A1 §12]. Reduced transparency does not apply: the phone draws no glass (P91).

## 13. Acceptance criteria, tests and open questions

Unit tests use jest-expo and Testing Library; flows use Maestro on an emulator (proposed) [06c §9].

| # | Acceptance criterion | Test |
| --- | --- | --- |
| 1 | With no token the guard opens `/sign-in`; with a token and a database that opens it opens K2, with no network | "K1 opens only without a device token" |
| 2 | With no token, a leftover database and key are deleted before the start shows | "K1 deletes what a cut-short wipe left" |
| 3 | "Sign in" with no screen lock shows its state and opens no browser; coming back with a lock continues | "K1 asks for a screen lock before sign-in" |
| 4 | `isConnected` false disables "Sign in" with its reason, and the network's return reads the settings again; `isInternetReachable` false alone blocks nothing | "K1 needs a connection once" |
| 5 | The request has response type `code`, PKCE S256, `openid profile`, `prompt=login`, `max_age=0` and no `offline_access` | "K1 sends a PKCE request" |
| 6 | `cancel` and `dismiss` show the cancelled banner; each OAuth code shows its banner; `error_description` never shows | "K1 maps each browser result to its state" |
| 7 | The access token reaches no vault entry, database, store snapshot or log | "K1 keeps the access token in memory only" |
| 8 | " fake 2026 " becomes "FAKE-2026"; I, L and O are read as 1, 1 and 0; a short code shows the validation message | "K1 normalises the code" |
| 9 | 422 `device-code-invalid` shows one message for unknown, used and expired; 422 `device-code-other-person` shows its banner | "K1 shows one message for a code that didn't work" |
| 10 | 403 shows "Only field engineers can enrol a phone" | "K1 stops a role that can't enrol" |
| 11 | 429 disables the button for `Retry-After` seconds, then announces the end | "K1 waits after too many tries" |
| 12 | A 401 keeps the code and resends after signing in again; a time-out retry reuses the `Idempotency-Key` and the same `device_token`; the body is `{ code, device_token, model, os_version, app_version, platform }` and the answer holds no token | "K1 retries the enrolment with one key" |
| 13 | Set-up writes the database key, then the database (key set first), then the device token last, to the vault only | "K1 sets up the phone in order" |
| 14 | The ready step names the workspace and person; "Open today" opens K2 with no download cursor, so K2 runs the first download; a restart on the ready step opens K2 | "K1 hands over to Today" |
| 15 | Below `min_app_version` the too-old state shows; `/update` keeps the data and syncs nothing | "K1 refuses an app too old for its server" |
| 16 | `.revoked` shows the removal banner with its count; "Sign in" clears it; a 401 without `device-revoked` wipes nothing | "K1 explains a removed phone" |
| 21 | A 401 `device-expired` shows the expired state and deletes nothing; a 426 `app-too-old` shows the too-old state and deletes nothing | "K1 keeps the data when the phone expires or is too old" |
| 22 | A refused `auth_time` shows "Sign in again to enrol." and keeps the code | "K1 asks for a fresh sign-in when the old one is over 10 minutes" |
| 17 | "Connect" refuses `http://`, adds `https://` to a bare host, and shows each server message | "K1 checks another server" |
| 18 | Mock services, emulator: start → browser → code → ready → K2 | Maestro: "K1 enrols a phone from sign-in to Today" |
| 19 | The network drops during enrolment, the code stays, and one retry enrols once | Maestro: "K1 recovers from a dropped connection" |
| 20 | TalkBack reaches every control in section 12's order; focus is on the title after the browser; at 200 % font scale on 360 × 640 nothing is clipped | Maestro: "K1 works with TalkBack and large text" |

**Approved by the user on 20 Nov 2026 (02b §4):**

- **K1 flow · P86:** the sign-in and enrolment flow of section 3 is approved as written.
- **K1-Q1 · P87:** "Use another server" on K1 takes the install's address and reads its public field settings.
- **K1-Q3 · P88:** one workspace per phone in V1. An enrolled phone never shows K1, so enrolling elsewhere means signing out on K9 first, after syncing.

**Before the V1 build:**
- **K1-Q2 (user) · Screen lock (approved, P90).** K1 refuses a phone with no screen lock, and says why. Still open: a lock removed after enrolment. Recommendation: K2 warns at each start and nothing is wiped.
- **K1-Q4 (architect) · The code (J16-Q1), still open in part.** ADR 0010 fixes its strength (at least 40 bits) and its tries (FA-17, below). Open: its lifetime; whether a wrong try or another person's try uses it up; whether "for someone else" stays apart from "didn't work". Recommendation: keep it apart, since the caller is signed in and rate-limited, the owner is never named, and the code is not used up.
- **K1-Q9 (user) · The removal notice.** Keep the workspace name and the count of unsynced results in the vault after a wipe, until the next sign-in, so K1 can say what happened. Recommendation: yes; it holds no workspace data.
- **K1-Q11 (user) · An early role check.** After sign-in, read `GET /v1/me` [DID · Endpoints] so a person who is a field engineer nowhere learns it before typing a code. Recommendation: yes. Until decided, K1 is built without it and the 403 covers the case.
- **K1-Q12 (user) · The address with the code.** J16 shows the server's address beside a new code on self-hosted installs. Recommendation: yes.

**Settled by ADR 0010 (20 Nov 2026):**
- **K1-Q5 · ADR 0010 (FA-8):** a plain bearer in Keystore-backed storage; 180 days absolute and 30 idle, no rotation; expiry answers 401 `device-expired`, keeps the data and re-enrols onto the same device row; a nullable `public_key` is reserved on `field.device`.
- **K1-Q6 · ADR 0010:** refresh tokens off; a 10-minute access token; `prompt=login` with `max_age=0`; `POST /v1/devices` refuses an `auth_time` older than 10 minutes; end-session after enrolment.
- **K1-Q7 · ADR 0010 (FA-9):** `GET /v1/public/field-config` holds no tenant data; `X-App-Version` on every call; an older app gets 426 `app-too-old` with `min_app_version`, which never wipes; the revoke check runs first; the floor rises only to a version at least 30 days old.
- **K1-Q8 · ADR 0010 (FA-17):** a `cs_definer` lookup by the code's hash; one problem type; 5 tries per person per 15 minutes and 10 per address of origin, before the lookup; codes of at least 40 bits.
- **K1-Q10 · ADR 0010:** (a) for V1 (a publicly trusted certificate); private authorities are revisited with the first self-hosted pilot.

**Open after ADR 0010:** **K1-Q13** · the problem type and status code of the "sign-in too old" refusal (the spec uses `sign-in-too-old`, 401, **proposed**).

**Settled in the group review (main thread, 20 Nov 2026):**
- The phone makes the device token and sends it in the body; the answer carries names and the device ID only (K1-Q5 answered).
- The database key and the database come first and the token is stored last, as 06c §5.2 step 5 now has it.
- `POST /v1/devices` is inferred (FA-17), not a source endpoint.
- The phone is a Pixel 8 on Android 14 with app version 1.2.0, as J16's fixture; `.tooOld` moves to 1.3.0 so that it stays above the app.
- Problem fixtures live in `apps/field/lib/mock/problem.fixtures.ts`, with K2's names.

**For a later step:**
- **Contract (step 2.5):** the field settings, the enrolment body and answer, the problem types (`device-code-invalid`, `device-code-other-person`, `enrol-not-allowed`, `device-revoked`, `app-too-old`) and the path (K1-Q8).
- **Phase 7, against the Expo SDK 58 documentation:** the AuthSession result types (`cancel`, `dismiss`, `locked`), `WebBrowser.warmUpAsync` on Android, the redirect route, `getEnrolledLevelAsync`, `Linking.sendIntent`, the SQLCipher key statement, edge to edge, and the package for the app version; Maestro is approved with Phase 7's dependencies.
- **Group cleanup:** `ActionBar` (K4) and the `Input` `code` variant join the phone kit's gallery before any screen uses them; the problem fixture names are listed once for K1 to K12.
