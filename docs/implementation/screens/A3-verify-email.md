# A3 · Verify email

## 1. Identity

| | |
| --- | --- |
| ID and name | A3 · Verify email [INV · A3] |
| Route | `/verify-email` in `(auth)` [06b · A3]. In Phase 3, M2's link opens `/verify-email?token=<token>` (inferred; A3-Q2). Once Keycloak serves it: Keycloak's verify-email step in the CellScribe theme, and M2's link is Keycloak's own [0009 · C15] |
| Release | MVP (no flag) |
| Label | Inferred [INV · A3]: an address is verified before it is used to sign in [INV · M2], and an invitation binds only to a verified address [0007 · B9; 0009 · C4]. Approved (P45): the resend timer and the link lifetime (section 13) |
| Can see it | A person whose sign-in, or whose new account from A2, waits on a verified address; anyone holding an M2 link |
| Can act on it | Resend: the person whose sign-in waits. Continue: the holder of a valid link. No capability applies |

## 2. Reference

No board. It follows A1 Sign in [patterns · A1]: the `(auth)` frame on the ambient ground, the sign-in card, the logo head, 44 px buttons and A1's footer. The resend button's waiting form follows the Buttons board: a disabled button explains itself [components · Button].

## 3. Purpose, entry points and exits

A person confirms they control their email address before it is used to sign in: the page shows where the link went, holds a resend timer, then confirms [INV · A3; INV · M2].

- **From:** A2 "Create account"; A1, when the password is right but the address is not verified; M2's link.
- **To:** "Continue to CellScribe" goes on with the sign-in that was waiting, to its `returnTo` (A2 for an invitation, else `/`); with no sign-in waiting, as when the link is opened on another device, it opens A1. "Back to sign in" and "Go to sign in" open A1.
- **Phase 3:** a Next.js page in `(auth)` on the mock session service [06 §5]. No email is sent: the link in M2's preview (`packages/emails`) and the fixture URLs reach the confirmation.
- **When Keycloak serves it:** Keycloak's verify-email step shows this card, sends M2 and checks its link [0009 · C15]. The countdown runs in the theme's page (inferred), and the copy moves to Keycloak message bundles; layout and copy stay the same [02 · P2]. Confirmed against the Keycloak and Keycloakify documentation in Phase 4.

## 4. Layout

- **Frame, card and footer as A1:** main `py-12 px-sign-in-inline`, centred; the card `max-w-sign-in-card p-8 gap-sign-in-card-gap rounded-sign-in-card`, a glass panel on the image and solid in Daylight; A1's footer row.
- **Head:** Logo `lg`; the h1 in `text-page-title`; the line in `text-body text-text-muted`, with the address in `font-medium text-text`.
- **Waiting:** a note in `text-secondary text-text-muted text-center`; Button secondary touch block for the resend; a centred "Back to sign in" link in `text-label`, `primary-text`, with A1's plain underline.
- **Confirmed** and **cannot use:** the head, then Button primary `lg` touch block.
- **Banner slot** under the head for a failed resend (Banner `critical`).
- **Loading:** Skeleton bars for the title and the line, and a 44 px button block, inside the card [05 §11].
- **Ground:** as A1, media slot `ambient-auth`.

## 5. Components

- Kit: `AmbientBackground`, Card, Logo `lg`, Button (secondary touch block with its waiting form; primary `lg` touch block), Link `plain`, Banner `critical`, Skeleton. Approved (P57) with A1: `AuthShell`, `AuthCard`.
- Feature parts (inferred, `features/account/components/`): the verify card and the resend countdown. Copy: namespace `auth`.
- No new component.

## 6. Data

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Address the link went to (confirmed) | string, email | — | inside the line, as sent | Phase 3: `verificationStatus` on `lib/session/session-service.mock.ts` (inferred). Keycloak: the verify-email step's own page | `lib/session/mocks/email-verification.fixtures.ts` · `verificationPending` |
| Last link sent at (inferred) | instant, UTC | — | not shown; starts the countdown | as above | `verificationPending` · `sentAt` |
| Resend available in (confirmed: a resend timer) | integer | seconds | "m:ss" in tabular numerals, counting down to 0:00 | computed in the page: 60 s after the last send (approved, P45), or the API's `Retry-After` when longer | `verificationPending` |
| Link token (inferred) | string | — | from `?token=`; never shown | M2's link (A3-Q2) | `verificationLinkValid` (token `verify-valid`), `verificationLinkExpired` (`verify-expired`) |
| Link result (inferred) | enum: `confirmed`, `cannot_use` | — | picks the confirmed or the cannot-use state | Phase 3: `confirmEmail(token)` on the mock session service (inferred). Keycloak: its own link [0009 · C15] | as above; any other token gives `cannot_use` |
| Waiting sign-in (inferred) | object: `returnTo` | — | where "Continue to CellScribe" leads | Phase 3: the mock session's memory. Keycloak: the flow's own state [ADR 0005 §1] | `verificationPending` · `returnTo` = `/invitations/inv-new` |

`verificationPending` holds `sara.nasser@example.com`, the new account from A2's fixture `invitationNew`.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Resend the link | the secondary button, once the countdown reaches 0:00 | sends a new M2 and restarts the countdown | the person whose sign-in waits | none | status "We sent a new link to sara.nasser@example.com." | banner "Couldn't send a new link. Try again in a moment."; a 429 keeps the button waiting for its `Retry-After` |
| Continue to CellScribe | primary button, confirmed state | goes on to the waiting sign-in's `returnTo`; with none, opens A1 | the holder of a valid link | none | the next page opens | — |
| Go to sign in | primary button, cannot-use state | opens A1; signing in with that address brings a new link | anyone | none | A1 opens | — |
| Back to sign in | link, waiting state | opens A1 | anyone | none | A1 opens | — |
| Retry | secondary button, failed link check | checks the link again | anyone | none | the result shows | the error state stays |

## 8. States

| State | When | Exact copy |
| --- | --- | --- |
| Loading | the link is being checked; scenario slow | Skeleton in the card, `aria-busy="true"`; a visually hidden status reads "Checking the link" |
| Default: waiting | after A2 or A1; scenario default | Title "Check your email". Line "We sent a link to sara.nasser@example.com. Open it to confirm your address." Note "The link works for 24 hours. If it hasn't arrived, check your spam folder." Button "Resend in 1:00", counting down, then "Resend the link". Link "Back to sign in" |
| Success: sent again | after "Resend the link" | Status "We sent a new link to sara.nasser@example.com." The countdown starts again at 1:00 |
| Success: confirmed | a valid link; `/verify-email?token=verify-valid` | Title "Email confirmed". Line "sara.nasser@example.com is confirmed." Button "Continue to CellScribe" |
| Error: link can't be used | an expired, used or unknown token; `/verify-email?token=verify-expired` | Title "This link can't be used". Line "It has expired or was already used. Sign in to get a new one." Button "Go to sign in" |
| Error: unavailable | the check or the resend fails; scenario error | Link check: critical icon, title "Couldn't confirm your email", line: the shared cause line (06 §9), such as "The request timed out." (confirming the email is a write, so no "Nothing was lost."), button "Retry" [Cards board]. Resend: banner "Couldn't send a new link. Try again in a moment." |
| Nothing waiting | `/verify-email` with no token and no sign-in waiting | A1 opens (inferred) |

Do not apply: Empty, No permission, Partial data, Not enough data, Stale, Waiting for approval, Offline, and Validation, since the page has no input. Scenarios empty, partial and no permission behave as default.

## 9. Overlays and emails

- Opens no overlay.
- M2 goes out when A3 opens from A2 or A1, and again on "Resend the link"; its link opens this page [INV · M2]. Keycloak sends it, with its own link, once it serves A3 [0009 · C15]. In Phase 3 nothing is sent.

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | As desktop: nothing outside the app frame changes (P156) |
| Desktop, 1280 and up | The card centred, 420 wide, as A1 |
| Laptop, 1024 to 1279 | The same |
| Tablet, 768 to 1023 | The same; controls are already 44 high |
| Phone, under 768 | Inline padding 16 [02 · DS4]; the card fills the width; a long address wraps inside the line; the ground shows the poster only [06 §11] |

## 11. Motion

- The countdown changes its digits once a second, with no animation.
- Controls change colour at `--dur-fast` [05 §8]; a busy button spins its icon; the skeleton pulses.
- The ambient video as A1. Reduced motion: the poster, still icons and skeletons, transitions at 0 s.

## 12. Accessibility

- Landmarks as A1: `main`, the card as a `section` labelled by its h1, the footer. Document title "Verify email · CellScribe", from the navigation entry [06 §3.1].
- One h1 per state. When the state changes to confirmed or cannot use, focus moves to the h1 (inferred).
- The waiting resend button uses `aria-disabled="true"`, not `disabled`, so it keeps focus and explains itself: its name carries the time left ("Resend in 0:42") [06 §8]. The countdown is not a live region; one polite status says "You can resend the link now" when it reaches 0:00.
- "We sent a new link…" is polite (`role="status"`); failures use `role="alert"`.
- The address is plain, selectable text. Keyboard order: the resend button, then "Back to sign in".
- Focus ring, contrast, reduced transparency and solid surfaces as A1.

## 13. Acceptance criteria, tests and open questions

Acceptance criteria:
- AC1. Opened after A2's "Create account", the page names `sara.nasser@example.com`, and the resend button counts down from 1:00.
- AC2. The resend stays unavailable until 0:00; once used, it sends one request and the countdown restarts at 1:00.
- AC3. A 429 with `Retry-After: 300` keeps the button waiting for 5:00.
- AC4. `verify-valid` shows "Email confirmed"; "Continue to CellScribe" opens `/invitations/inv-new` when that sign-in waits, and A1 when nothing waits.
- AC5. `verify-expired` and an unknown token show the cannot-use state with its exact copy.
- AC6. `/verify-email` with no token and no sign-in waiting opens A1.
- AC7. Scenario error shows both unavailable copies; scenario slow shows the skeleton.
- AC8. The countdown announces nothing each second; "You can resend the link now" is announced once.
- AC9. axe finds no serious or critical violation in either theme, in every state.
- AC10. At 390 there is no horizontal scroll and a long address wraps.

Tests (titles carry the screen ID):
- Unit: "A3 counts down before a resend" (AC1, AC2); "A3 waits for Retry-After after a 429" (AC3); "A3 confirms a valid link" (AC4); "A3 refuses an expired or unknown link" (AC5); "A3 with nothing waiting opens A1" (AC6); "A3 shows the unavailable states" (AC7); "A3 announces the resend once" (AC8).
- Flow: "A2 to A3: a new person creates an account, confirms the email and joins" (AC4), shared with A2.
- Accessibility and visual: "A3 has no serious accessibility violations" (AC9); "A3 at 1920, 1440, 1280, 1024, 768 and 390" (AC10).

Open questions:

Approved by the user on 19 Nov 2026 (02 §12):
- A3-Q1 · Resend timer (P45): 60 seconds, restarted by each resend.
- A3-Q2 · Verify link lifetime (P45): 24 hours, single use.

Settled in the group review (main thread, 19 Nov 2026):
- A3-Q2, the token: Phase 3 adds `?token=` to `/verify-email`; 06b's A3 row carries it.

**Built in batch 3.2** (25 Nov 2026):

- A link is confirmed once for each token, whatever the mounting. The resend button stays the same element, so focus stays on it. Continue opens the waiting page by a full load.
