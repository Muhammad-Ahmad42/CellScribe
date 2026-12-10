# A1 · Sign in

## 1. Identity

| | |
| --- | --- |
| ID and name | A1 · Sign in [INV · A1] |
| Route | `/sign-in` in `(auth)`, with `?returnTo=<path>` [06b · A1]. Once Keycloak serves it: Keycloak's login page in the CellScribe theme, and `/sign-in` only starts the sign-in flow [02 · P2; 06b · Counts] |
| Release | MVP (no flag). The "or" divider and the company sign-in button: V1, flag `single_sign_on`, read from public deployment settings, since no `/v1/me` exists before sign-in; in the Keycloak theme, the realm's own identity providers decide [06b · A1; 06b · Flags] |
| Label | Confirmed [INV · A1; board a1-sign-in]. Parts are labelled where they appear: confirmed, inferred or proposed |
| Can see it | Anyone without a session. A person with a session who opens it goes straight on to `returnTo` or `/` (inferred: an identity provider does the same while its session lives) |
| Can act on it | Anyone without a session; no capability applies ("public" [06b · A1]). Company sign-in: anyone, once `single_sign_on` is on |

## 2. Reference

- One of the six designed screens: it must match its captures at 1440 in both themes [MP 3; 05 §14].
- Boards: `reference/extracted/boards/a1-sign-in.html` (default) and `reference/extracted/boards/a1-sign-in--wrong-password.html` (the error state).
- Screenshots at 1440 × 900: `reference/screenshots/a1-sign-in--midnight.png`, `reference/screenshots/a1-sign-in--daylight.png`, `reference/screenshots/a1-sign-in--midnight--wrong-password.png`, `reference/screenshots/a1-sign-in--daylight--wrong-password.png`.
- Measurements: `reference/extracted/measurements.json`, key `a1-sign-in`. Pattern: [patterns · A1], the model for every sign-in and setup screen.
- Built with the release set to V1 [02 · P25]. The board's "V1" tag and the line "Single sign-on arrives with V1" are design notes and are never built [patterns · A1; 02 · S3]. How this meets the pixel match: AC1 in section 13.

## 3. Purpose, entry points and exits

An invited person signs in with their work email and password, or from V1 with their company account, and lands where they were going.

- **From:** any signed-in page opened without a session, with `returnTo` [06 §3.3]; `/` without a session; A6 "Sign in again" [INV · A6]; signing out in O2; an email link opened while signed out [06 §3.4]; A2 "Sign in to join"; "Back to sign in" on A3, A4 and A5; "Try again" on A7.
- **To:** `returnTo` when it is safe, else `/`, which opens the start route, or B1 or A8 for a person with no membership [06 §3.3]; A4 through "Forgot password?"; A3 when the address is not verified; A7 for a disabled or locked account, or a failed company sign-in (V1).
- **Phase 3:** a Next.js page in `(auth)` on the mock session service, `lib/session/session-service.mock.ts`; a wrong password gives the error state [06 §5].
- **When Keycloak serves it (Phase 4 on):** a Keycloak theme built with Keycloakify from the same tokens and components. The route becomes Keycloak's and the copy moves to Keycloak message bundles; layout and copy stay the same [02 · P2; 0009 · C15]. `/sign-in` starts the authorisation code flow and keeps `returnTo` through it; the callback sets the encrypted session cookie and no token reaches the browser [ADR 0005 §1, §2]. Page names and theme settings are confirmed against the Keycloak and Keycloakify documentation in Phase 4.

## 4. Layout

Measured at 1440 × 900 on the V1 reference [board a1-sign-in; `measurements.json`].

| Region | Rule | Measured |
| --- | --- | --- |
| Page | `flex min-h-screen flex-col` over the ground | 1440 × 900 |
| Main | `flex flex-1 items-center justify-center py-12 px-sign-in-inline` | 1440 × 860; padding 48 × 20 |
| Card | a `section` labelled by the h1; Card in its sign-in form: `w-full max-w-sign-in-card p-8 flex flex-col gap-sign-in-card-gap rounded-sign-in-card`; a glass panel on the image, solid in Daylight | 420 × 544 at x 510, y 158; border 1, padding 32, gap 22, radius 20 |
| Head | `flex flex-col items-center gap-sign-in-head text-center`: Logo `lg`, then a `flex flex-col gap-1` block with the h1 (`text-page-title`) and the line (`text-body text-text-muted`) | 354 × 114 at y 191: logo 48, gap 14, title 28, gap 4, line 20 |
| Banner | error states only: Banner `critical`, `role="alert"`, between the head and the form | 354 × 64: two lines at 13/20, padding 12 × 14 |
| Form | `flex flex-col gap-4`: Field "Work email"; Field "Password", whose label row is `flex justify-between items-baseline` (the label, then "Forgot password?"); the "Sign in" button | 354 × 208 at y 327: each field 66 (label 16, gap 6, input 44), button 44 |
| "or" divider (V1) | `flex items-center gap-3`: two `flex-1 h-hairline bg-glass-line` rules around "or" in `text-meta-inline text-text-muted`; `aria-hidden="true"` | 354 × 20 at y 557 |
| Company sign-in (V1) | `flex flex-col gap-stack-tight` holding the secondary button | 354 × 70 at y 599 with the design note; 44 without it |
| Footer | `flex flex-wrap justify-center gap-y-wrap-row gap-x-sign-in-footer px-sign-in-inline pb-6 text-meta text-text-muted`: the line and two links | 40 high at the bottom (16 plus 24); one row at 1440 |

The card is centred in main, so its top moves with its height (worked out from the measured parts):

| Release and state | Card height | Card top |
| --- | --- | --- |
| V1 reference, with the design note | 544 | 158 |
| V1 wrong-password reference, with the note | 630 | 115 |
| V1 as built | 518 | 171 |
| V1 wrong password as built | 604 | 128 |
| MVP | 410 | 225 |
| MVP wrong password | 496 | 182 |

Controls [05 §10; 05b]:
- Inputs: `h-control-touch` (44). The password input has `pe-12`; IconButton `sm` (32) "Show password" sits at `end-input-action-offset` (6).
- "Sign in": Button primary, `lg`, touch, block: 44 high, `rounded-control-lg` (12), `px-btn-lg-inline` (20), label `text-sign-in-action` (600 15/24).
- "Continue with your company account": Button secondary, touch, block: 44 high, radius `md` (10), `text-control`, a 16 px building icon before the label; on the image it takes the control fill and edge [05 §7].
- "Forgot password?": `text-label` without label tracking, in `primary-text`, with the plain underline the board draws. Footer links: Mist, the same plain underline.

Ground:
- Midnight: `AmbientBackground` in the `(auth)` layout, media slot `ambient-auth` (a video and its poster, planned in step 1D). The reference shows the export's background image (A1-Q2). A scrim keeps every text at AA [MP 8.3; 06 §11].
- Daylight: solid, with no image and no video, as the Daylight capture shows.
- Reduced transparency, or solid surfaces: the solid ground and a solid card, no blur [05 §7; 02 · P43].

## 5. Components

Kit [05 §10; components]:
- `AmbientBackground` (media), Card, Logo `lg`, Field, Input (touch, end action), IconButton `sm`, Button (primary `lg` touch block; secondary touch block), Banner `critical`, Link.
- Feature parts in `features/account/components/` (inferred): the sign-in form and the company sign-in block. Copy: namespace `auth` [06 §2.1; 06 §12].

Variants the board draws inline. Under DS6 they are kit variants; 05 §10 does not list them yet:
- Card `sign-in`: `p-8 gap-sign-in-card-gap rounded-sign-in-card max-w-sign-in-card` (05b names the tokens).
- Link `plain`: the browser's own underline, no offset or thickness, in the colour the caller sets. `cs-link`'s 2 px offset would move pixels.
- Button `lg` touch with its label in `text-sign-in-action`.

Approved (P57):

| Name | Purpose | Variants | Extends |
| --- | --- | --- | --- |
| `AuthShell` (`components/layout`) | The page frame of `(auth)` and `(setup)`: the ambient ground, the centred main and the footer row. Two features use it, `account` and `workspaces` [06 §3.1] | none; slots for the card and the footer items | board a1-sign-in |
| `AuthCard` (`components/layout`) | The sign-in card: Logo `lg`, the h1, one line, an optional banner, then the body. A1 to A7 share it, and the setup screens may | none; a banner slot | board a1-sign-in; Cards board |
| `Divider` `labelled` | A hairline split by one short word, in `glass-line` in both themes | plain (Card's divider), labelled | Cards board; board a1-sign-in |

## 6. Data

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Work email (confirmed) | string, email | — | as typed; trimmed before it is sent | Phase 3: `signIn` on `lib/session/session-service.mock.ts` (inferred). Keycloak: the browser flow's username and password form | `lib/session/mocks/sign-in.fixtures.ts` · `signInAccounts` |
| Password (confirmed) | string | — | masked; plain while "Show password" is on; never logged or stored by the web tier | as above | `sign-in.fixtures.ts` · `demoPassword` |
| Sign-in result (inferred) | enum: `signed_in`, `wrong_credentials`, `email_not_verified`, `disabled`, `locked` | — | decides the banner, A3 or A7 | the `signIn` answer; with Keycloak, the flow's own outcome | `signInAccounts` · `active`, `unverified`, `disabled`, `locked`; any other pair gives `wrong_credentials` |
| `returnTo` (inferred) [06b · A1] | string, path | — | kept only when it starts with one `/`, holds no scheme, host, `//`, backslash or control character, and is not `/sign-in`, `/session-expired` or `/sign-in-failed`; otherwise `/`. One check in `lib/navigation`, shared with A6 (inferred) | the query; with Keycloak, the session handler keeps it through the flow [ADR 0005 §1] | `sign-in.fixtures.ts` · `returnToCases` |
| Company sign-in on (V1) | boolean | — | the divider and the button render only when on | Phase 3: `publicSettings` on the mock session service, from the toolbar's release (inferred). Keycloak: the realm's identity providers [06b · A1] | `lib/session/mocks/public-settings.fixtures.ts` · `publicSettingsMvp`, `publicSettingsV1` |
| Footer link targets (inferred, A1-Q1 settled) | URL | — | open in the same tab | public deployment settings, as for the flag | `publicSettingsV1` · `statusUrl`, `privacyUrl` |

- `signInAccounts.active` is `muhammad.aziz@example.com`, verified, a member of North region, so D1 greets Muhammad as drawn [board d1-home]. After sign-in, `/v1/me` comes from the toolbar's role preset [06 §5].
- An unknown address and a wrong password get the same answer in the same time, so the page never tells whether an account exists (inferred; the rule of [0009 · C3]).
- The lockout rule behind `locked` is approved (P45) and set out in A7: `sign-in.fixtures.ts` · `lockoutRule`.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Sign in | "Sign in", or Enter in either field | checks both fields, then signs in and opens `returnTo` or `/` | anyone without a session | none | the next page opens | section 8: messages under the fields; the wrong-password or unavailable banner; A3; A7 |
| Show or hide the password | IconButton in the password field | switches the input between masked and plain; focus stays on the button | anyone | none | label "Show password" or "Hide password", eye or eye-off icon, `aria-pressed` | — |
| Forgot password | "Forgot password?" | opens A4 carrying the typed email in memory, never in the URL (inferred: WCAG 3.3.7 [DID · Accessibility]) | anyone | none | A4 opens | — |
| Continue with your company account (V1, `single_sign_on`) | the secondary button | Phase 3: the mock signs in, or fails under scenario error. Keycloak: hands over to the identity provider and back [ARCH · Key decisions] | anyone | none | the next page opens | A7 with `reason=company_sign_in_failed` and a reference |
| Service status, Privacy | footer links | open their targets (A1-Q1) | anyone | none | — | — |

## 8. States

| State | When | Exact copy |
| --- | --- | --- |
| Default | page opened; scenario default | Title "Sign in to CellScribe". Line "Telecom KPI analysis and reporting". Labels "Work email" and "Password"; placeholder "name@company.com"; link "Forgot password?"; button "Sign in". V1: "or", then "Continue with your company account". Footer: "Invitation only: ask your workspace admin for access", "Service status", "Privacy" [board a1-sign-in] |
| Loading | after submitting, until the answer; scenario slow | "Sign in" keeps its label and shows its loading form (`aria-busy`, spinning icon); a visually hidden status reads "Signing in". The fields and the company button are disabled meanwhile, so one click sends one request |
| Error: wrong password | the pair matches no account; scenario default with any password but the fixture's | Banner: "That email and password don't match. Check both and try again." The email stays; the password is cleared and focused (inferred) [board a1-sign-in--wrong-password] |
| Error: unavailable | time-out, network or 5xx; scenario error | Banner: "Couldn't reach CellScribe. Check your connection and try again." Both fields keep what was typed |
| Validation | submitting with a field missing or malformed | Under "Work email": "Enter your work email", or "Enter a full address, like name@company.com". Under "Password": "Enter your password". Focus goes to the first field with a message; nothing typed is lost [Inputs board] |
| Email not verified | the right password for an address not yet verified | A3 opens, with no message here (inferred) [INV · M2] |
| Disabled or locked | the right password for a disabled account; the attempt that locks an account, or any attempt during the lock (A7-Q1, A7-Q2) | A7 opens with `reason=disabled` or `reason=locked`, and a reference |
| Success | signed in | no message; the next page opens |

Do not apply: Empty, No permission, Partial data, Not enough data, Stale, Waiting for approval and Offline. The page holds no workspace data; a person with no membership signs in, then meets B1 or A8 [06 §3.3]. Scenarios empty, partial and no permission behave as default.

## 9. Overlays and emails

- Opens no overlay. O14 never shows here: there is no session.
- Sends no email itself. An address that is not verified goes to A3, which sends M2; Keycloak sends it once it serves A3 [0009 · C15].

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | As desktop: nothing outside the app frame changes (P156) |
| Desktop, 1280 and up | As measured: the card centred, 420 wide; the footer on one row |
| Laptop, 1024 to 1279 | The same |
| Tablet, 768 to 1023 | The same. On touch screens the show-password button grows its hit area to 44 [02 · DS5] |
| Phone, under 768 | Main and footer inline padding 16 [02 · DS4]; the card fills the width (358 at 390) and keeps its padding 32; the footer wraps with a row gap of 6; the ground shows the poster, never video [06 §11]. On a short screen the page scrolls and the card's top never clips (inferred) |

From 768 up the inline padding stays the board's 20 [patterns · A1]; DS4's 28 and 24 are for the app's main [05 §6.1].

## 11. Motion

- The card and the banner appear without motion. `(auth)` has no page-change preset; 06 §4 sets it on the workspace layout only.
- Inputs change their border colour, and buttons their background, border and colour, at `--dur-fast` (120 ms, ease-out) [05 §8].
- The busy "Sign in" button spins its icon (`animate-spinner`).
- The ambient video loops, the only loop besides loaders; it pauses for reduced motion, a hidden tab and data saver, and phones show the poster [MP 8.1; 06 §11].
- Reduced motion: the poster instead of video, a still busy icon, transitions at 0 s [05 §8].

## 12. Accessibility

- Landmarks: `main`; the card is a `section` labelled by the only h1, "Sign in to CellScribe"; the footer is `contentinfo`. Document title "Sign in · CellScribe", from the navigation entry [06 §3.1].
- Credential fields: visible labels; the email input has `type="email"`, `autocomplete="username"`, `autocapitalize="none"` and `spellcheck="false"`; the password input has `autocomplete="current-password"` [board a1-sign-in].
- No puzzle or memory test: paste works in both fields, password managers fill them, and "Show password" lets people check what they typed (WCAG 3.3.8) [DID · Accessibility].
- Keyboard order, as drawn: Work email, Forgot password?, Password, Show password, Sign in, then (V1) the company button, Service status, Privacy. Enter submits from either field; "Show password" is `type="button"`.
- Errors: the banner keeps `role="alert"` [board a1-sign-in--wrong-password]; a field message is tied with `aria-describedby` and its input gets `aria-invalid`. Focus goes to the password after a wrong password, and to the first invalid field after validation.
- Focus ring: `focus-visible:focus-ring` on links and buttons; `focus:focus-ring focus:border-primary` on inputs [05 §10].
- Contrast: AA in Midnight and Daylight. The footer sits on the ground with no panel, as drawn, so the scrim must hold 12 px Mist at 4.5:1 at the brightest point of the poster and of the video.
- Targets: inputs and buttons are 44; "Forgot password?" passes 2.5.8 by spacing, since a 24 px circle on it clears the input.
- Reduced transparency and solid surfaces as in section 4; the system preference always applies, and the solid-surfaces setting when this browser holds it [02 · P43].

## 13. Acceptance criteria, tests and open questions

Acceptance criteria:
- AC1. At 1440 × 900 with release V1, the default state matches the reference within 0.1 % in Midnight and Daylight, with the Demo data badge masked [02 · P13; 06 Q17]. The match runs against the set without design notes (backlog B3): without the note line the card is 26 px shorter and sits 13 px lower, so today's captures differ across the whole card.
- AC2. The wrong-password state matches its captures the same way. The capture submits a wrong password and then empties the email field, since the board draws both fields empty.
- AC3. With release MVP, the "or" divider and the company button are absent from the DOM, and the card is 410 high at 1440 × 900.
- AC4. A wrong password and an unknown address give the same banner; the email stays, and the password is empty and focused.
- AC5. `returnTo=/w/ws_019a8c3e/approvals` opens that page after sign-in; `https://example.org`, `//example.org`, `/\example.org` and `/sign-in` open `/`.
- AC6. With the fixture password, `signInAccounts.unverified` opens A3 and `.disabled` opens A7 with `reason=disabled`; any attempt on `.locked` opens A7 with `reason=locked`.
- AC7. Missing and malformed fields show the copy of section 8 under the field, and the typed values stay.
- AC8. "Show password" switches the input type, its label and `aria-pressed`, and submits nothing.
- AC9. The inputs carry `autocomplete="username"` and `autocomplete="current-password"`, and paste works in both.
- AC10. Scenario error shows the unavailable banner; under scenario slow a double click sends one request.
- AC11. axe finds no serious or critical violation in either theme, in the default, wrong-password and validation states.
- AC12. At 390 there is no horizontal scroll, the inline padding is 16 and the ground is the poster.
- AC13. With reduced motion the video never plays and the busy icon stays still.

Tests (titles carry the screen ID):
- Visual: "A1 matches the reference at 1440 in Midnight and Daylight (V1)" (AC1); "A1 wrong-password state matches the reference" (AC2); "A1 at 1280, 1024, 768 and 390" (AC12).
- Flow: "A1 signs in and returns to the page asked for" (AC5); "A1 drops a returnTo that leaves the origin" (AC5); "A1 sends a disabled or locked account to A7" (AC6); "A1 sends an unverified address to A3" (AC6).
- Unit: "A1 shows the wrong-password message and keeps the email" (AC4); "A1 gives the same message for an unknown email" (AC4); "A1 hides company sign-in when single_sign_on is off" (AC3); "A1 validates the email and password fields" (AC7); "A1 show-password toggle" (AC8); "A1 credential fields carry autocomplete" (AC9); "A1 shows the unavailable banner and sends one request" (AC10).
- Accessibility and motion: "A1 has no serious accessibility violations" (AC11); "A1 respects reduced motion" (AC13).

Open questions:

For a later step:
- **A1-Q2 · The ground.** The reference shows the export's background image, while the `(auth)` layout plays a video [06 §11]. The media plan and the test plan settle it in step 1D; the recommendation (a) stands: the video's poster is the export's background image, so reduced motion, data saver, hidden tabs, phones and the captures all show the reference ground.
- **A1-Q3 (V1) · The company button's provider.** One realm serves every organisation in the MVP [0007 · B9]. Backlog B25: decided with J5 before V1 (recommendation: email first, then the organisation's provider found by its domain).

Settled in the group review (main thread, 19 Nov 2026):
- A1-Q1: "Service status" and "Privacy" take their URLs from the public deployment settings (06 Q24); a link whose URL is not set is hidden (inferred).
- A1-Q4: the session's fixtures live in `lib/session/mocks/` (06 §7).

The lockout values and the password rules are part of P45.
