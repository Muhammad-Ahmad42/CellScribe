# J1 · Profile

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5, with [PLAN · heading] for the Product plan and [ARCH · heading] for the System Architecture. **Inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | J1 · Profile [INV · J1] |
| Route | `/account/profile`, route group `(app)`, inside the app frame (C1) with the last workspace's rail and Settings current (P53); the settings menu shows "Your account" with this entry current [06b · J1; C1 §4.4, §4.5] |
| Release | MVP (no flag). One part is V1: the "Company sign-in" row, flag `single_sign_on` (read from the organisation's flags) [06b · Flags] |
| Label | inferred [INV · J1]. The fields name, email, language, theme and how you sign in are the inventory's. The solid surfaces setting is approved (P43). Each field's rule and endpoint carries its own label in section 6 |
| Can see it | Anyone signed in; the account pages are open to everyone [06b · Rail areas, J1]. A person with no membership sees it too, in the rail of C1 §4.5 |
| Can act on it | The signed-in person, on their own account only. No capability is checked; the API refuses any other account [0009 · /v1/me] |

## 2. Reference

Not designed. It follows "Forms and settings", the Inputs and Cards boards [reference-design]: `reference/extracted/boards/inputs.html` (Field, Input, Select, Switch, SegmentedControl, help and error lines) and `cards.html` (Card, Banner). Screenshots: `reference/screenshots/inputs--midnight.png`, `inputs--daylight.png`, `cards--midnight.png`, `cards--daylight.png`. The page sits in C1's frame like E7's body, with the settings menu of C1 §4.4 at the start. The password block follows A5's rules list [A5 · section 6; P57's `PasswordRules`].

## 3. Purpose, entry points and exits

Let a person see and change how they appear and sign in: their name, language, theme and password [INV · J1].

- **Entry.** O2's "Profile" [INV · O2]; the settings menu's "Your account" group; the address typed [C1 §4.4].
- **Exits.** J2 through the settings menu; any rail area. "Change password" leaves for Keycloak's update-password page, themed as CellScribe's sign-in pages, and returns to J1 [ADR 0010 · J1-Q1]. A new password ends the person's other sessions and Keycloak sends its notice; this session stays [J1-Q2].

## 4. Layout

Inside C1: main at most 1180 wide, padding 24 × 28 × 40, regions 20 apart [patterns · shell]. Page layout as C1 §4.4 (P71): the menu first, then a content column holding the page header, the banner slot and the body, so the menu is first in the keyboard order at every width. From 1024 they sit side by side, 20 apart (`gap-page-region`); below 1024 they stack, the menu's full-width secondary Button naming "Profile" first. The widths below are worked out from C1's rules and the Cards board (no measurement exists for an undesigned screen).

| Region | Rule | Kit and utilities |
| --- | --- | --- |
| Settings menu | First in the order. 240-wide column at the start from 1024; below, a full-width secondary Button naming "Profile" that opens the list in place [C1 §4.4] | `SettingsMenu` (C1, approved for the H to J specs) |
| Content column | The rest of main, 864 at 1440, with no narrower cap; a stack, gap 20 (`gap-page-region`), holding the page header, the banner slot and the cards | `min-w-0 flex flex-col gap-page-region` |
| Page header, plain | Title "Profile" and the Mist line "Your account in CellScribe" at the start; no action in the header (one primary Button sits in the form, below) | `PageHeader` |
| Details card | Card, padding 18 × 20, a form, fields 16 apart: Your name, Work email (read-only), Language; the primary "Save changes" and the Mist `text-meta` line "Saved to your account" at the foot | `Card`, `Field`, `Input` 40, `Select`, `Button` |
| Appearance card | Card with two rows, each a label and help line at the start and its control at the end (wraps under at the narrow widths): Theme (SegmentedControl "Light", "Dark", in that order, approved, P95, as the Glass board draws it); Solid surfaces (Switch) | `Card`, `SegmentedControl`, `Switch` |
| How you sign in | Card with rows: "Password" (Mist line, secondary "Change password" at the end); V1 "Company sign-in" (read-only line). "Change password" starts Keycloak's update-password action (`kc_action=UPDATE_PASSWORD`) and leaves the page; there is no password form in the card (ADR 0010 · J1-Q1 (b)) | `Card`, `Button` |

The appearance card has no Save: the two controls act at once (section 7).

## 5. Components

- Kit [components; 05 §10]: PageHeader, Card, Field, Input, Select, Switch, SegmentedControl, Button (primary, secondary), Banner (critical), Toast, Tooltip, Skeleton, LoadingState, ErrorState, VisuallyHidden, `ActionButton`, `Gate` [06 §8]. `SettingsMenu` is an approved component (C1 §5). `PasswordRules` is not used here (A5 keeps it). No new component.
- Icons, proposed and mapped at step 2.2 [05 §9]: `lock`.
- Code home, feature `account` [06 §2.2]: `components/profile-form.tsx`, `appearance-card.tsx`, `sign-in-card.tsx`, `schemas/profile-schema.ts`, `services/profile-service.ts` (`.mock.ts`, `.http.ts`), `store/profile-store.ts`. The session store keeps `display_name` for the avatar and the greeting, so a saved name updates it [06 §5]. Theme: next-themes at the root [06 §11]. The solid surfaces choice: the ground provider [06 §11]. Copy in `account`.

## 6. Data

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Your name | string | — | trimmed, 2 to 80 characters (**proposed**); `autocomplete="name"` | `GET /v1/me` → `user.display_name`; written by `PATCH /v1/me` (**inferred**: no source has a write for the profile [04 §9.3]) | `features/account/mocks/profile.fixtures.ts` · `profileFixtures.muhammadAziz` ("Muhammad Aziz"; the export's persona, initials "MA"); `lib/session/mocks/me.fixtures.ts` · `meFixtures.twoWorkspaces` |
| Work email | string, email | — | read-only; `autocomplete="username"` | `GET /v1/me` → `user.email` (**inferred**) | `profileFixtures.muhammadAziz` ("muhammad.aziz@example.com", A1's active account) |
| Language | enum, `en` | — | Select with the one option "English", disabled | next-intl's one locale [06 §12] | none: configuration |
| Theme | enum `dark`, `light` | — | "Dark" is Midnight, "Light" is Daylight [06 §11]; default `dark`; kept in this browser | next-themes in the browser; no endpoint (06 Q18) | none: browser storage |
| Solid surfaces | boolean | — | Switch; default off, or on when the browser reports reduced transparency; kept in this browser (**inferred**: beside the theme, as P43 puts it) | the ground provider; no endpoint | none: browser storage |
| Password | — | — | a Mist line, never the password | — | — |
| Change password start | redirect | — | The web tier's route starts Keycloak's application-initiated action `kc_action=UPDATE_PASSWORD` on the themed page; Keycloak applies the realm's password rules (P45) and shows its own messages (**decision**, ADR 0010 · J1-Q1) | web tier route `GET /auth/change-password` (builds the authorization request; no API call, no password reaches CellScribe) | `lib/session/mocks/keycloak-return.fixtures.ts` · `keycloakReturn.success`, `.cancelled` (**proposed**) |
| Return result | enum `success`, `cancelled` | — | Keycloak returns to J1 with `kc_action_status` (**inferred**; check against Keycloak 26.8.1 at build) | the same return address | `keycloakReturn` |
| Other sessions | — | — | Ended on success, the web tier's own records too; Keycloak sends its notice (one more Keycloak email beside M2 and M3) [ADR 0010 · J1-Q2] | Keycloak and the web tier's session record | — |
| Company sign-in (V1) | boolean | — | "On" when the organisation signs people in with its provider [06b · Flags] | `/v1/me` → `organisations[].flags.single_sign_on` for the flag; whether this person uses it is **not in any source** (J1-Q3) | `meFixtures.twoWorkspaces`; `meFixtures.managerV1` |
| Last workspace | ID | — | the rail's workspace | the cookie of the workspace layout [06 §3.3] | set in the test |
| Error | `AppError`; `errors[]` | seconds | section 8 | problem+json [06 §6.2] | `lib/mock/problem.fixtures.ts` · `problemFixtures.timeout`, `.rateLimited`, `.forbidden` |

**Field rules** (Zod; server `errors[]` land on the same fields; input stays) [06 §10]:

| Field | Rule | Message under the field |
| --- | --- | --- |
| Your name | required | "Enter your name" |
| | 2 to 80 characters | "Use 2 to 80 characters" |

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Save changes | Primary "Save changes", or Enter in the name field | Zod check, then `PATCH /v1/me` with `display_name` and an `Idempotency-Key` made once per click [06 §6.4]. The session store takes the new name | own account | none | Toast "Profile saved"; the avatar initials and the menu update | 422: message under the field. 5xx or time-out: critical banner above the card. 429: alert toast. Input kept |
| Change theme | A segment of "Theme" | next-themes sets `data-theme` at once; kept in this browser | anyone signed in | none | the page changes theme; the segment is pressed | — |
| Change solid surfaces | The Switch | The ground provider swaps the glass panels and the image for solid surfaces at once | anyone signed in | none | the panels turn solid | — |
| Change password | Secondary "Change password" | Leaves for Keycloak's update-password page (`kc_action=UPDATE_PASSWORD`), which returns to J1. On success the other sessions end and Keycloak sends its notice | own account | the unsaved-changes guard when the name is dirty [06 §10] | On return with success: Toast "Password changed. Your other sessions were signed out." | Cancelled on Keycloak's page: back on J1, no toast. The page can't start: critical banner "Couldn't open the password page. Try again." |
| Open another settings page | The settings menu | Navigates | the entry's capability | the unsaved-changes guard when the name form is dirty | the page changes | — |
| Retry | The error state's "Retry" | Reloads the profile | signed in | none | the form fills | the error stays, with its reference |

## 8. States

| State | When | Exact copy | Scenario |
| --- | --- | --- | --- |
| Default | `/v1/me` answers | Title "Profile". Line "Your account in CellScribe". Details: "Your name", "Work email" (help "This is the email you sign in with."), "Language" ("English"; help "CellScribe is available in English only."), "Save changes". Appearance: "Theme" (help "Dark is Midnight. Light is Daylight. Kept in this browser."), "Dark", "Light"; "Solid surfaces" (help "Use plain panels instead of glass and the background image. Kept in this browser."). Card "How you sign in": "Password" · "You sign in with your email and password. Changing it signs you out on your other devices." · "Change password". V1: "Company sign-in" · "On for your organisation." | default |
| Leaving for the password page | after "Change password" | The button shows its loading form and a status region says "Opening the password page" | slow |
| Back from the password page | return with `kc_action_status` | `success`: Toast "Password changed. Your other sessions were signed out." `cancelled`: nothing is shown | `keycloakReturn.success`, `.cancelled` |
| Loading | `/v1/me` still loading | The title and the card heads show at once; the fields are 40-high Skeletons with 12-high labels; `aria-busy="true"`. The Appearance card shows at once: it needs no data | slow |
| Error | `/v1/me` fails | In the content column: ErrorState "Couldn't load your profile", then the shared cause line and "Nothing was lost." (06 §9), such as "The request timed out. Nothing was lost.", "Reference {traceId}", "Retry". Appearance still works | error |
| Rate limited | 429 | Alert toast "Too many requests. Try again in {seconds} seconds." | `problemFixtures.rateLimited` |
| Validation | Zod, or a 422 | The name messages in section 6, under the field; focus moves to it | default |
| Saving | the request runs | The button keeps its label and shows its loading form; a status region says "Saving your profile"; the fields are read-only while it runs | slow |
| Error on save | 5xx or time-out | Critical banner: "Couldn't save your profile. Your input is kept. Try again." (a failed write makes no claim that nothing changed). Time-out: "The request timed out. Try again; nothing will be saved twice." | error on write |
| Password page won't open | the start route fails | Critical banner "Couldn't open the password page. Try again." | error |
| No permission | the write answers 403 | Critical banner "You can't change this account." and the fields turn read-only | no permission |
| Success | a write answers | Toast "Profile saved"; after the password page, "Password changed. Your other sessions were signed out." | default |
| Not applicable | Empty, Partial data, Not enough data, Stale, Waiting for approval, Offline | A single-record form. Scenarios empty, partial and stale behave as default | — |

## 9. Overlays and emails

- J1 opens no overlay of its own. O2 links here. O14 is mounted at the root; an unsaved name is kept as a draft keyed by user, scope and form (P35; ADR 0010 · 06 Q25; no password is ever kept). The frame's O1 to O4 apply [C1].
- No CellScribe email is sent from here. Keycloak sends its own notice of a changed password, one more beside M2 and M3 (J1-Q2); it names no workspace (P107).

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | Main grows to 1520 (C1 §10, P156). The settings menu keeps its width and the content column takes the room; side cards, forms and dialogs keep their desktop width |
| Desktop, 1280 and up | Settings menu column of 240 and the content column beside it, 20 apart; the content column takes the rest of main (864 at 1440); each Appearance row shows its label at the start and its control at the end |
| Laptop, 1024 to 1279 | Icon rail, padding 24. The settings menu column stays at the start; the content column takes the rest |
| Tablet, 768 to 1023 | Menu sheet. The settings menu becomes the full-width secondary Button "Profile", first in the order, with the content column under it; the cards stack at full width |
| Phone, under 768 | Bottom bar, padding 16. One column. The Appearance controls wrap under their labels; the SegmentedControl and the Switch keep their size and grow their hit area to 44 on coarse pointers [02 · DS5]. "Change password" is full width |

Test widths 1920, 1440, 1280, 1024, 768 and 390.

## 11. Motion

05 §8 presets only (P42); no list stagger.

| What | When | Motion | Reduced motion |
| --- | --- | --- | --- |
| Page content | arriving | The frame's fade with the 8 px rise [C1] | Fade |
| Theme change | the segment is pressed | Colours change over `--dur-fast`; the page does not fade | At once |
| Switch thumb | toggled | Slides over `--dur-fast` | At once |
| Buttons | hover, press, saving | Colour at `--dur-fast`; the busy icon spins | Still icon |
| Toasts | after a save | Slide in and out over `--dur-panel` | Fade |

## 12. Accessibility

- `h1` is "Profile"; the document title "Profile · CellScribe". Each card is a `section` labelled by its `h2`: "Details", "Appearance", "How you sign in".
- Every field has a visible label; help lines tied with `aria-describedby`; errors with `aria-invalid` and `aria-describedby`; the first invalid field takes focus. Work email is read-only and still focusable. Language is `aria-disabled` and its help line says why.
- Theme is a group named "Theme" of two buttons with `aria-pressed` [components · SegmentedControl]; the Switch is `role="switch"` with `aria-checked`, named "Solid surfaces".
- "Change password" is a button that navigates away; its loading form is announced as "Opening the password page". On return, focus goes to the page heading and the success toast is `role="status"`. The password fields are Keycloak's, where WCAG 3.3.8 is the theme's job.
- Keyboard order: the settings menu, Your name, Save changes, Theme, Solid surfaces, Change password. Toasts are `role="status"`, failures `role="alert"`.
- `--focus-ring` on every control; AA in both themes; cards solid under reduced transparency or solid surfaces. Turning on solid surfaces must itself keep focus on the Switch.

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | The page shows the name, read-only email, English language, theme, solid surfaces and sign-in rows with the copy of section 8 | "J1 shows the profile with its help text" |
| 2 | Saving a changed name sends one `PATCH` with one idempotency key, and the avatar initials update | "J1 saves the name and updates the avatar" |
| 3 | Each rule of section 6 shows its message under its field and keeps the input | "J1 shows each field message under its field" |
| 4 | A 5xx keeps every value and shows the critical banner; a retry reuses the key | "J1 keeps typed values after a server error" |
| 5 | Theme changes at once and survives a reload in the same browser | Playwright: "J1 keeps the theme per browser" |
| 6 | Solid surfaces makes the cards solid and removes blur, with no reload | Playwright: "J1 turns on solid surfaces" |
| 7 | "Change password" leaves for the update-password action with `kc_action=UPDATE_PASSWORD` and a return address on J1; there is no password field on the page | "J1 starts Keycloak's update-password action" |
| 8 | A return with success shows "Password changed. Your other sessions were signed out."; a cancelled return shows nothing | "J1 handles the return from the password page" |
| 9 | Leaving with a changed name shows the guard | "J1 guards unsaved changes" |
| 10 | "Company sign-in" shows only with `single_sign_on` on | "J1 shows company sign-in at V1 only" |
| 11 | The rail is the last workspace's with Settings current; "Your account" is current in the settings menu | Playwright: "J1 shows the last workspace's rail" |
| 12 | At 1920, 1440, 1280, 1024, 768 and 390 the layout follows section 10 with no sideways scroll | Playwright: "J1 at the test widths" |
| 13 | No serious or critical axe violation in both themes, in default and error | Playwright: "J1 passes accessibility checks in both themes" |

**Approved by the user on 20 Nov 2026 (02b §3):**

- **J1-Q5 · P77:** the name can change; the work email cannot.
- **J1-Q6 · P77:** theme and solid surfaces apply at once, outside Save.

**Before the V1 build:**

- **J1-Q3 · Company sign-in row (V1)** (user). The inventory says "how you sign in" but no source says what the row shows for a person who signs in with company sign-in, or whether such a person can still set a password. Options: (a) show "Company sign-in" as a read-only line and hide "Change password" for those people; (b) show both. Recommendation: (a). Decide with J5 before V1.

**Settled by ADR 0010 (20 Nov 2026):**

- **J1-Q1 · ADR 0010:** (b); a button starts Keycloak's update-password action (`kc_action=UPDATE_PASSWORD`, checked against Keycloak 26.8.1's documentation) on the themed page and returns to J1; the in-card password form is gone.
- **J1-Q2 · ADR 0010:** end the other sessions and send Keycloak's notice; the web tier ends its own session records too. The notice is one more Keycloak email beside M2 and M3.
- **J1-Q4 · ADR 0010 (06 Q25):** the draft key is user, scope and form; passwords, tokens and mailbox credentials are never kept. J1 has no password field now.

**For a later step:**

- The inferred endpoints (`PATCH /v1/me`, `POST /v1/me/password`) and the `user.email` field are fixed with the contract at step 2.5. Where the solid surfaces choice is stored joins 06 Q18.

**Built in batch 3.6** (27 Nov 2026): Built in `features/account` (`profile-*`). PATCH `/v1/me` sends `If-Match` and a key (P235). The password change links to the web tier's `/auth/change-password`, which Phase 4 builds (B79). The V1 company sign-in row is not drawn.
