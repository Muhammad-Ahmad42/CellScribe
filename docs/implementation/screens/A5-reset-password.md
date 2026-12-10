# A5 · Reset password

## 1. Identity

| | |
| --- | --- |
| ID and name | A5 · Reset password [INV · A5] |
| Route | `/reset-password/[resetToken]` in `(auth)` [06b · A5]. Once Keycloak serves it: the update-password page that M3's own link opens, in the CellScribe theme [0009 · C15; 02 · P2] |
| Release | MVP (no flag) |
| Label | Inferred [INV · A5]. The inventory row gives its parts: the new password twice, the rules checked as you type, and a version for an expired link. Approved (P45): the rules, the link lifetime and ending the other sessions (section 13) |
| Can see it | The holder of the reset token, from M3 [06b · A5] |
| Can act on it | The holder of a valid, unused reset token; no capability applies |

## 2. Reference

No board. It follows A1 Sign in [patterns · A1]: the `(auth)` frame on the ambient ground, the sign-in card, the logo head, 44 px fields with the show-password button, the banner slot and A1's footer. The rules list is `PasswordRules`, approved (P57) with A2.

## 3. Purpose, entry points and exits

A person sets a new password from M3's link, sees the rules met as they type, and is signed in [INV · A5].

- **From:** M3's link [INV · M3].
- **To:** after saving, the person is signed in and `/` opens the start route, with the toast "New password saved"; "Send a new link" on the expired state opens A4; "Back to sign in" opens A1.
- **Phase 3:** a Next.js page in `(auth)` on the mock session service [06 §5].
- **When Keycloak serves it:** M3's own link opens Keycloak's update-password page in this layout, and finishing it signs the person in through the usual callback [0009 · C15; ADR 0005 §1]. The copy moves to Keycloak message bundles; layout and copy stay the same [02 · P2]. Confirmed against the Keycloak and Keycloakify documentation in Phase 4.

## 4. Layout

- **Frame, card and footer as A1:** main `py-12 px-sign-in-inline`, centred; the card `max-w-sign-in-card p-8 gap-sign-in-card-gap rounded-sign-in-card`, a glass panel on the image and solid in Daylight; A1's footer row.
- **Head:** Logo `lg`; the h1 in `text-page-title`; the line in `text-body text-text-muted`.
- **Form:** `flex flex-col gap-4`: Field "Work email" (read-only); Field "New password" and Field "Confirm new password", each with `pe-12` and IconButton `sm` at `end-input-action-offset`; `PasswordRules` after the two fields; Button primary `lg` touch block; a centred "Back to sign in" link in `text-label`, `primary-text`, with A1's plain underline.
- **Expired:** the head with its own title and line; Button primary `lg` touch block "Send a new link"; the "Back to sign in" link.
- **Banner slot** under the head: Banner `critical` when saving fails.
- **Loading:** Skeleton bars for the title and the line, three 66 px field blocks and a 44 px button block [05 §11].
- **Ground:** as A1, media slot `ambient-auth`.

## 5. Components

- Kit: `AmbientBackground`, Card, Logo `lg`, Field, Input (touch, read-only, end action), IconButton `sm`, Button (primary `lg` touch block; secondary touch block), Link `plain`, Banner `critical`, Skeleton, Toast (on the next page). Approved (P57) with A1: `AuthShell`, `AuthCard`. Approved (P57) with A2: `PasswordRules`.
- Feature part (inferred, `features/account/components/`): the reset form. Copy: namespace `auth`.

## 6. Data

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Work email (inferred: password managers save the new password against it; WCAG 3.3.7) | string, email | — | read-only field | Phase 3: `checkResetLink(token)` on `lib/session/session-service.mock.ts` (inferred), which returns the account's address. Keycloak: the update-password page | `lib/session/mocks/password-reset.fixtures.ts` · `resetLinkValid` |
| Link state (confirmed: a version for an expired link) | enum: `valid`, `expired` | — | picks the form or the expired state | as above | `resetLinkValid` (token `reset-valid`), `resetLinkExpired` (`reset-expired`); any other token reads as expired |
| New password (confirmed) | string | — | masked, plain while shown; the rules checked as you type | Phase 3: `resetPassword({ token, password })` on the mock session service (inferred). Keycloak: the update-password form | `lib/session/mocks/password-policy.fixtures.ts` · `passwordPolicy`, `commonPasswords` |
| Confirm new password (confirmed: "twice") | string | — | masked; must equal the new password | as above | — |
| Password rules (approved, P45) | list of rules | characters, for the length rules | each rule shown as met or not met | Phase 3: the fixture policy. Keycloak: the realm's password policy | `passwordPolicy` |
| Reset token (inferred) | string | — | from the path; never shown | the route; with Keycloak, M3's own link | `resetLinkValid` · `token` |
| Link lifetime (approved, P45) | integer | minutes | "60 minutes" in the expired copy | the realm's setting once Keycloak serves it; Phase 3, the fixture | `password-reset.fixtures.ts` · `resetLinkLifetime` |

- `resetLinkValid` belongs to `muhammad.aziz@example.com`, the active account of A1's fixtures.
- Rules shown as you type: "At least 12 characters", "Not your email address", "Both entries match". Checked on save: not on the common-password list, and at most 128 characters (approved, P45).
- The token never appears on the page, and the referrer policy keeps it out of other sites' logs [06 §16].

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Save and sign in | the primary button, or Enter in either password field | checks both fields, saves the password, uses up the link and signs the person in; `/` opens | the holder of a valid token | none | toast on the next page: "New password saved" | messages under the fields; the expired state if the link ran out meanwhile; banner "Couldn't save your password. Try again." |
| Show or hide a password | IconButton in each password field | as A1, for that field only | anyone | none | "Show password" or "Hide password", `aria-pressed` | — |
| Send a new link | primary button, expired state | opens A4 | anyone | none | A4 opens | — |
| Back to sign in | link | opens A1 | anyone | none | A1 opens | — |
| Retry | secondary button, failed link check | checks the link again | anyone | none | the form or the expired state shows | the error state stays |

## 8. States

| State | When | Exact copy |
| --- | --- | --- |
| Loading | the link is being checked; scenario slow | Skeleton in the card, `aria-busy="true"`; a visually hidden status reads "Checking the link" |
| Default | a valid token; `/reset-password/reset-valid` | Title "Set a new password". Line "Choose a new password for your CellScribe account." Labels "Work email", "New password" and "Confirm new password". Rules "At least 12 characters", "Not your email address" and "Both entries match". Button "Save and sign in". Link "Back to sign in" |
| Saving | after submitting, until the answer; scenario slow | The button keeps its label and shows its loading form; a visually hidden status reads "Saving your password". One click sends one request |
| Validation | submitting with a field missing or failing | "Enter a new password". "Enter the password again". "Choose a password that meets the rules", with the unmet rules marked. "The two passwords don't match", under the second field. On save: "This password is too common. Choose another." or "Use 128 characters or fewer". Nothing typed is lost |
| Error: expired link | `reset-expired`, a used or unknown token, or a link that runs out while the form is open | Title "This link has expired". Line "Reset links work once, for 60 minutes. Ask for a new one." Button "Send a new link". Link "Back to sign in" |
| Error: unavailable | the check or the save fails; scenario error | Link check: critical icon, title "Couldn't check the link", line: the shared cause line and "Nothing was lost." (06 §9), such as "The request timed out. Nothing was lost.", button "Retry" [Cards board]. Saving: banner "Couldn't save your password. Try again." A failed write makes no claim that nothing changed |
| Success | the password is saved | The person is signed in; the start page opens with the toast "New password saved" |

Do not apply: Empty, No permission, Partial data, Not enough data, Stale, Waiting for approval, Offline. Scenarios empty, partial and no permission behave as default.

## 9. Overlays and emails

- Opens no overlay.
- M3's link opens this page [INV · M3]; once Keycloak serves it, the link is Keycloak's own [0009 · C15]. No email is sent from here.

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | As desktop: nothing outside the app frame changes (P156) |
| Desktop, 1280 and up | The card centred, 420 wide, as A1 |
| Laptop, 1024 to 1279 | The same |
| Tablet, 768 to 1023 | The same; the show-password buttons grow their hit area to 44 on touch screens [02 · DS5] |
| Phone, under 768 | Inline padding 16 [02 · DS4]; the card fills the width; the rules wrap; the ground shows the poster only [06 §11]; the form scrolls and the card's top never clips (inferred) |

## 11. Motion

- No entrance motion; a rule's icon and colour change at `--dur-fast`, with nothing else moving [05 §8].
- Controls change colour at `--dur-fast`; the busy button spins its icon; the skeleton pulses.
- The ambient video as A1. Reduced motion: the poster, still icons and skeletons, transitions at 0 s.

## 12. Accessibility

- Landmarks as A1: `main`, the card as a `section` labelled by its h1, the footer. Document title "Reset password · CellScribe", from the navigation entry [06 §3.1].
- One h1 per state; when the page settles into the form or the expired state, focus moves to the h1 (inferred).
- Work email: read-only with `autocomplete="username"`. Both password fields: `autocomplete="new-password"`, paste allowed, each with its own show-password toggle (WCAG 3.3.8) [DID · Accessibility].
- `PasswordRules` is tied to both password inputs with `aria-describedby`; each rule carries a hidden "met" or "not met". Typing announces nothing; one polite status says "All password rules met" when they are, and the unmet rules are announced on submit.
- Field messages use `aria-describedby` and `aria-invalid`; the save banner uses `role="alert"`.
- Keyboard order: Work email (read-only, still focusable), New password, its show button, Confirm new password, its show button, Save and sign in, Back to sign in.
- Focus ring, contrast, reduced transparency and solid surfaces as A1.

## 13. Acceptance criteria, tests and open questions

Acceptance criteria:
- AC1. `reset-valid` shows the form with `muhammad.aziz@example.com` read-only.
- AC2. The three rules update as you type, "Both entries match" included.
- AC3. Saving a password from `commonPasswords` shows "This password is too common. Choose another." and keeps both fields.
- AC4. Saving a valid pair signs the person in, opens `/` with the toast "New password saved", and the same link then shows the expired state.
- AC5. `reset-expired` and an unknown token show the expired state; "Send a new link" opens A4.
- AC6. Under scenario slow the skeleton shows, then the busy button, and a double click sends one request.
- AC7. Scenario error shows both unavailable copies.
- AC8. The fields carry `autocomplete="username"` and `autocomplete="new-password"`, and paste works.
- AC9. axe finds no serious or critical violation in either theme, in every state; at 390 there is no horizontal scroll.

Tests (titles carry the screen ID):
- Unit: "A5 checks the rules as you type" (AC2); "A5 refuses a common password and keeps the fields" (AC3); "A5 shows the expired-link state" (AC5); "A5 sends one request" (AC6); "A5 shows the unavailable states" (AC7); "A5 password fields carry autocomplete" (AC8).
- Flow: "A4 to A5: reset the password and sign in" (AC1, AC4), shared with A4.
- Accessibility and visual: "A5 has no serious accessibility violations" (AC9); "A5 at 1920, 1440, 1280, 1024, 768 and 390" (AC9).

Open questions:

Approved by the user on 19 Nov 2026 (02 §12):
- A5-Q1 · Reset link lifetime (P45): 60 minutes, single use.
- A5-Q2 · Other sessions after a reset (P45): yes, every other session ends.

The password rules are A2-Q2 (P45).

**Built in batch 3.2** (25 Nov 2026):

- Busy stays on until the app opens. After saving, `/?notice=passwordSaved` opens by a full load and the start page shows the toast. A common-password line goes once the password is changed.
