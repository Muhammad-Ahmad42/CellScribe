# A4 · Forgot password

## 1. Identity

| | |
| --- | --- |
| ID and name | A4 · Forgot password [INV · A4] |
| Route | `/forgot-password` in `(auth)` [06b · A4]. Once Keycloak serves it: the first page of Keycloak's reset-credentials flow, in the CellScribe theme [02 · P2] |
| Release | MVP (no flag) |
| Label | Inferred [INV · A4]: sign-in with a password cannot recover without it. The same reply whether or not the address exists is the inventory's own rule [INV · A4] |
| Can see it | Anyone; no session is needed |
| Can act on it | Anyone; no capability applies |

## 2. Reference

No board. It follows A1 Sign in [patterns · A1]: the `(auth)` frame on the ambient ground, the sign-in card, the logo head, a 44 px field and button, the banner slot and A1's footer. The "Back to sign in" link takes the form of A1's "Forgot password?".

## 3. Purpose, entry points and exits

A person who forgot their password asks for a reset link, and the reply never tells whether the address has an account [INV · A4].

- **From:** A1 "Forgot password?", with the typed email carried in memory; "Send a new link" on A5's expired state.
- **To:** the sent state on this page; M3's link opens A5 [INV · M3]; "Back to sign in" opens A1.
- **Phase 3:** a Next.js page in `(auth)` on the mock session service [06 §5].
- **When Keycloak serves it:** the reset-credentials flow's first page shows this card, and Keycloak sends M3 with its own link [0009 · C15]. The copy moves to Keycloak message bundles; layout and copy stay the same [02 · P2]. Confirmed against the Keycloak and Keycloakify documentation in Phase 4.

## 4. Layout

- **Frame, card and footer as A1:** main `py-12 px-sign-in-inline`, centred; the card `max-w-sign-in-card p-8 gap-sign-in-card-gap rounded-sign-in-card`, a glass panel on the image and solid in Daylight; A1's footer row.
- **Head:** Logo `lg`; the h1 in `text-page-title`; the line in `text-body text-text-muted`.
- **Form:** `flex flex-col gap-4`: Field "Work email" with an Input at `h-control-touch`; Button primary `lg` touch block; then a centred "Back to sign in" link in `text-label`, `primary-text`, with A1's plain underline.
- **Sent:** the head with its own title and line; a note in `text-secondary text-text-muted text-center`; Button secondary touch block "Back to sign in".
- **Banner slot** under the head: Banner `critical` when the request fails.
- **Ground:** as A1, media slot `ambient-auth`.

## 5. Components

- Kit: `AmbientBackground`, Card, Logo `lg`, Field, Input (touch), Button (primary `lg` touch block; secondary touch block), Link `plain`, Banner `critical`. Approved (P57) with A1: `AuthShell`, `AuthCard`.
- Feature part (inferred, `features/account/components/`): the forgot-password form. Copy: namespace `auth`.
- No new component.

## 6. Data

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Work email (confirmed) | string, email | — | as typed, or carried from A1; trimmed | Phase 3: `requestPasswordReset(email)` on `lib/session/session-service.mock.ts` (inferred). Keycloak: the reset-credentials flow's form | `lib/session/mocks/password-reset.fixtures.ts` · `resetRequest` |
| Reply (confirmed: the same either way) | empty answer | — | the sent state, the same for any well-formed address; it echoes only what was typed | as above; the answer carries nothing about the account | `resetRequest`, tried with `muhammad.aziz@example.com` (an account) and `nobody@example.com` (none) |
| Link lifetime in the copy (approved, P45) | integer | minutes | "60 minutes" | the realm's setting once Keycloak serves it; Phase 3, the fixture | `password-reset.fixtures.ts` · `resetLinkLifetime` |

Known and unknown addresses are answered in the same time, so timing tells nothing either (inferred). The mock waits a fixed delay for both; Keycloak's behaviour is confirmed in Phase 4.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Send the reset link | the primary button, or Enter in the field | checks the field, then asks for M3 for that address | anyone | none | the sent state | messages under the field; banner "Couldn't send the link. Check your connection and try again." |
| Back to sign in | the link on the form, or the secondary button once sent | opens A1 | anyone | none | A1 opens | — |

## 8. States

| State | When | Exact copy |
| --- | --- | --- |
| Default | page opened; scenario default | Title "Reset your password". Line "Enter your work email and we'll send you a link to set a new password." Label "Work email"; placeholder "name@company.com". Button "Send the reset link". Link "Back to sign in" |
| Loading | after submitting, until the answer; scenario slow | The button keeps its label and shows its loading form (`aria-busy`, spinning icon); a visually hidden status reads "Sending the link". One click sends one request |
| Validation | submitting with the field missing or malformed | "Enter your work email", or "Enter a full address, like name@company.com". What was typed stays [Inputs board] |
| Success: sent | any well-formed address, with or without an account | Title "Check your email". Line "If sara.nasser@example.com has a CellScribe account, a reset link is on its way." Note "The link works once, for 60 minutes. If it hasn't arrived, check your spam folder." Button "Back to sign in" |
| Error: unavailable | time-out, network or 5xx; scenario error | Banner: "Couldn't send the link. Check your connection and try again." The address stays |

Do not apply: Empty, No permission, Partial data, Not enough data, Stale, Waiting for approval, Offline. Scenarios empty, partial and no permission behave as default.

## 9. Overlays and emails

- Opens no overlay.
- M3 goes out only when the address has an account, and its link opens A5 [INV · M3]. Keycloak sends it once it serves A4 [0009 · C15]. In Phase 3 nothing is sent; M3's preview links to A5's fixture.

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | As desktop: nothing outside the app frame changes (P156) |
| Desktop, 1280 and up | The card centred, 420 wide, as A1 |
| Laptop, 1024 to 1279 | The same |
| Tablet, 768 to 1023 | The same; controls are already 44 high |
| Phone, under 768 | Inline padding 16 [02 · DS4]; the card fills the width; a long address wraps in the sent line; the ground shows the poster only [06 §11] |

## 11. Motion

- No entrance motion; moving to the sent state swaps the card's content without animation.
- Controls change colour at `--dur-fast` [05 §8]; the busy button spins its icon.
- The ambient video as A1. Reduced motion: the poster, a still icon, transitions at 0 s.

## 12. Accessibility

- Landmarks as A1: `main`, the card as a `section` labelled by its h1, the footer. Document title "Forgot password · CellScribe", from the navigation entry [06 §3.1].
- One h1 per state. After sending, focus moves to the new h1, "Check your email", so the change is announced (inferred).
- Work email: `type="email"`, `autocomplete="username"`, `autocapitalize="none"`, `spellcheck="false"`; prefilled from A1 when typed there, so nothing is asked twice (WCAG 3.3.7) [DID · Accessibility].
- A field message is tied with `aria-describedby` and the input gets `aria-invalid`; the banner uses `role="alert"`.
- Keyboard order: Work email, Send the reset link, Back to sign in; Enter submits.
- Focus ring, contrast, reduced transparency and solid surfaces as A1.

## 13. Acceptance criteria, tests and open questions

Acceptance criteria:
- AC1. An email typed on A1 arrives here prefilled, and no URL holds it.
- AC2. `muhammad.aziz@example.com` and `nobody@example.com` reach the same sent state with the same copy, apart from the echoed address, after the same delay.
- AC3. Missing and malformed addresses show the copy of section 8 under the field, and what was typed stays.
- AC4. Under scenario slow the button is busy and a double click sends one request.
- AC5. Scenario error shows the banner and keeps the address.
- AC6. "Back to sign in" opens A1 from both states.
- AC7. axe finds no serious or critical violation in either theme, in every state; at 390 there is no horizontal scroll.

Tests (titles carry the screen ID):
- Unit: "A4 gives the same reply whether or not the address exists" (AC2); "A4 carries the email from A1" (AC1); "A4 validates the address" (AC3); "A4 sends one request" (AC4); "A4 shows the unavailable banner" (AC5).
- Flow: "A4 to A5: reset the password and sign in" (AC2, AC6).
- Accessibility and visual: "A4 has no serious accessibility violations" (AC7); "A4 at 1920, 1440, 1280, 1024, 768 and 390" (AC7).

Open questions: none of its own. The link lifetime in the sent copy is A5-Q1.

**Built in batch 3.2** (25 Nov 2026):

- The carried address is read from memory and dropped once A4 shows it. The field is read-only while the request runs.
