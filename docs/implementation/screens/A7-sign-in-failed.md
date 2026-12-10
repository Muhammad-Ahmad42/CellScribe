# A7 · Sign-in failed

## 1. Identity

| | |
| --- | --- |
| ID and name | A7 · Sign-in failed [INV · A7] |
| Route | `/sign-in-failed` in `(auth)`, with `?reason=` and `?reference=` [06b · A7]. Once Keycloak serves it: Keycloak's error page in the CellScribe theme, for failures inside Keycloak; failures the web tier's callback sees still need a page (A7-Q3) [02 · P2] |
| Release | MVP (no flag). The company sign-in reason: V1, flag `single_sign_on` [06b · Flags] |
| Label | Inferred [INV · A7]. Its parts are the inventory's: a disabled or locked account, a failed company sign-in, a reference code for support. Approved (P45): the lockout rule and what this page reveals (section 13) |
| Can see it | Anyone; no session is needed. The page shows only the fixed copy of its reason and never names an account (inferred) |
| Can act on it | Anyone; no capability applies |

## 2. Reference

No board. It follows A1 Sign in [patterns · A1]: the `(auth)` frame on the ambient ground, the sign-in card, the logo head, a 44 px button and A1's footer. The reference follows the Inputs board's read-only "Workspace ID" field and its help line, "Read-only. Quote it when you contact support." [board inputs].

## 3. Purpose, entry points and exits

A person whose sign-in failed for a reason that retyping cannot fix learns why, what to do next, and which reference to quote [INV · A7].

- **From:** A1, for a disabled or locked account; A1's company sign-in (V1); from Phase 6, the web tier's sign-in callback when the flow returns an error [06b · A7].
- **To:** "Try again" or "Back to sign in" opens A1. Contacting the admin happens outside CellScribe, with the reference.
- **Phase 3:** a Next.js page in `(auth)`. The mock session service sends A1's `disabled` and `locked` fixtures here, and the company button under scenario error (V1) [06 §5].
- **When Keycloak serves it:** Keycloak's error page shows this card for disabled and locked accounts and for identity-provider failures; the copy moves to Keycloak message bundles, and layout and copy stay the same [02 · P2; 0009 · C15]. Where the reference comes from then is A7-Q3. Confirmed against the Keycloak and Keycloakify documentation in Phase 4.

## 4. Layout

- **Frame, card and footer as A1:** main `py-12 px-sign-in-inline`, centred; the card `max-w-sign-in-card p-8 gap-sign-in-card-gap rounded-sign-in-card`, a glass panel on the image and solid in Daylight; A1's footer row.
- **Head:** Logo `lg`; the h1 for the reason in `text-page-title`; the line in `text-body text-text-muted`.
- **Reference**, when well formed: Field "Reference" with a read-only Input at `h-control-touch`, its value in `font-mono text-code`; the help line in `text-meta text-text-muted`.
- **Action:** Button primary `lg` touch block, the only button.
- No banner slot and no loading form: the card itself is the message.
- **Ground:** as A1, media slot `ambient-auth`.

## 5. Components

- Kit: `AmbientBackground`, Card, Logo `lg`, Field, Input (touch, read-only), Button (primary `lg` touch block). Approved (P57) with A1: `AuthShell`, `AuthCard`.
- Feature part (inferred, `features/account/components/`): the failure card. Copy: namespace `auth`.
- No new component.

## 6. Data

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Reason (confirmed) | enum: `disabled`, `locked`, `company_sign_in_failed` (V1); any other value reads as unknown | — | picks the title, the line and the button | `?reason=` [06b · A7]. Phase 3: set by the mock session service from A1 (inferred). Phase 6: also set by the web tier's callback | `lib/session/mocks/sign-in-failed.fixtures.ts` · `signInFailedReasons` |
| Reference (confirmed: a code for support) | string | — | shown only when it is 32 lowercase hexadecimal characters, the form of the `trace_id` every error carries [DID · Conventions]; anything else is dropped and the field hidden | `?reference=` [06b · A7]: the trace ID of the failed attempt, which the server logs (inferred), as errors give "the trace ID for support" [DID · States every screen handles] | `sign-in-failed.fixtures.ts` · `signInFailedReference` = `4bf92f3577b34da6a3ce929d0e0e4736`, the source's example trace ID [DID · Examples] |
| Failed attempts before a lock (approved, P45) | integer | attempts | "5" in the locked line | the lockout rule: Phase 3, the fixture; Keycloak, its brute-force detection | `lib/session/mocks/sign-in.fixtures.ts` · `lockoutRule` |
| Lock period (approved, P45) | integer | minutes | "15 minutes" in the locked line | as above | `lockoutRule` |

- `company_sign_in_failed` reads as unknown while `single_sign_on` is off (inferred).
- Anyone can write these two parameters into a link, so the page shows only the fixed copy of a known reason and a well-formed code, never other text from the URL (inferred).
- The lock is a duration, not a clock time: before sign-in there is no workspace time zone to name [MP 7].

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Try again | the primary button, for `locked`, `company_sign_in_failed` and an unknown reason | opens A1 | anyone | none | A1 opens | — |
| Back to sign in | the primary button, for `disabled`, where trying again cannot help | opens A1 | anyone | none | A1 opens | — |
| Contact the admin | the line and the reference's help line; no link (inferred, as A1's footer does it) | the person asks their admin outside CellScribe, quoting the reference | anyone | none | — | — |

## 8. States

| State | When | Exact copy |
| --- | --- | --- |
| Disabled | `?reason=disabled`; A1 with `signInAccounts.disabled` and the fixture password | Title "This account is disabled". Line "An admin turned it off, so you can't sign in. Ask your admin to turn it back on." The reference when present. Button "Back to sign in" |
| Locked | `?reason=locked`; A1 with `signInAccounts.locked` | Title "This account is locked for now". Line "After 5 wrong passwords in a row, CellScribe locks the account for 15 minutes. Wait, then try again." The reference when present. Button "Try again" |
| Company sign-in failed (V1) | `?reason=company_sign_in_failed`; A1's company button under scenario error | Title "Company sign-in didn't work". Line "Your company's sign-in service didn't let you in. Try again, or ask your admin to check your access." The reference. Button "Try again" |
| Unknown reason | any other reason, or none | Title "Couldn't sign you in". Line "Something went wrong while signing you in. Try again, and if it keeps happening, ask your admin." The reference when present. Button "Try again" |
| Reference | a well-formed `reference` with any reason | Label "Reference"; the code; help "Quote it when you contact your admin." |

Do not apply: Loading (the page makes no request), Empty, No permission, Partial data, Not enough data, Stale, Waiting for approval, Offline, Validation and Success. The page is itself a failure state, and no scenario changes it.

## 9. Overlays and emails

- Opens no overlay and sends no email.
- Repeated failed sign-ins raise an operations alert, whose first action is to investigate and lock affected accounts [ARCH · Operations]; this page plays no part in it.

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | As desktop: nothing outside the app frame changes (P156) |
| Desktop, 1280 and up | The card centred, 420 wide, as A1 |
| Laptop, 1024 to 1279 | The same |
| Tablet, 768 to 1023 | The same; controls are already 44 high |
| Phone, under 768 | Inline padding 16 [02 · DS4]; the card fills the width; the 32-character reference fits on one line at 390 (about 230 px at `text-code`); the ground shows the poster only [06 §11] |

## 11. Motion

- Nothing moves on the card; the button changes colour at `--dur-fast` [05 §8].
- The ambient video as A1. Reduced motion: the poster, transitions at 0 s.

## 12. Accessibility

- The h1 states the reason; the document title is "Sign-in failed · CellScribe", from the navigation entry [06 §3.1].
- No redirect and no timer: the page waits for the person.
- The reference is a read-only input labelled "Reference", focusable and selectable, tied to its help with `aria-describedby`; the mono face keeps similar characters apart [05 §4].
- Keyboard order: the reference, then the button.
- Focus ring, contrast, reduced transparency and solid surfaces as A1.

## 13. Acceptance criteria, tests and open questions

Acceptance criteria:
- AC1. Each of the four reasons shows its exact copy and its button.
- AC2. `reference=4bf92f3577b34da6a3ce929d0e0e4736` shows in the read-only field; a reference with other characters, or another length, hides the field.
- AC3. An unknown or missing reason shows the general state; so does `company_sign_in_failed` with `single_sign_on` off.
- AC4. A1's `disabled` and `locked` fixtures land here with their reasons, and no copy holds the email address.
- AC5. "Try again" and "Back to sign in" open A1.
- AC6. axe finds no serious or critical violation in either theme, for every reason; at 390 there is no horizontal scroll and the reference stays on one line.

Tests (titles carry the screen ID):
- Unit: "A7 shows the copy for each reason" (AC1); "A7 shows only a well-formed reference" (AC2); "A7 treats an unknown reason as a general failure" (AC3); "A7 buttons open A1" (AC5).
- Flow: "A1 sends a disabled or locked account to A7" (AC4), shared with A1.
- Accessibility and visual: "A7 has no serious accessibility violations" (AC6); "A7 at 1920, 1440, 1280, 1024, 768 and 390" (AC6).

Open questions:

Approved by the user on 19 Nov 2026 (02 §12):
- A7-Q1 · Lockout rule (P45): 5 wrong passwords in a row lock the account for 15 minutes; the count resets after a successful sign-in or 12 hours without a failure; no permanent lock.
- A7-Q2 · What A7 reveals (P45): "disabled" only after the right password; "locked" after the failure that locks it, and for any attempt during the lock.

Settled in the group review (main thread, 19 Nov 2026):
- A7-Q3: failures the web tier's sign-in callback sees stay on `/sign-in-failed` in Next.js, with the web tier's trace ID; Keycloak's error page serves the rest (06b's A7 row); its event ID is checked in Phase 4.
- A7-Q4: the instruction and the reference only, as A1's footer does.
