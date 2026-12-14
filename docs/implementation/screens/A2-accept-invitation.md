# A2 · Accept invitation

## 1. Identity

| | |
| --- | --- |
| ID and name | A2 · Accept invitation [INV · A2] |
| Route | `/invitations/[invitationToken]` in `(auth)` [06b · A2]. Once Keycloak serves the sign-in pages, the route that starts the invitation flow is open: 06 Q12 |
| Release | MVP (no flag) |
| Label | Inferred [INV · A2]: the inventory's own example of a screen a confirmed function cannot work without [INV · Sources, labels and counting rules]; access is by invitation only [02 · I3]. Its states follow ADR 0009 C4 (decided). Approved (P45): the invitation lifetime and the password rules (section 13) |
| Can see it | The holder of the invitation token, signed in or not [06b · A2] |
| Can act on it | "Create account": the token holder, for the invited address only. "Join the workspace": a signed-in person whose verified email matches the invited address, while the token is unused and unexpired [0009 · C4]. No capability applies |

## 2. Reference

No board. It follows A1 Sign in [patterns · A1]: the `(auth)` frame on the ambient ground, the sign-in card, the logo head, 44 px fields and buttons, the banner slot above the form and A1's footer. The read-only field, its help line and the error line follow the Inputs board.

## 3. Purpose, entry points and exits

An invited person sees who invited them, to which workspace and with which role, sets up an account or signs in, and joins the workspace.

- **From:** the link in M1 [INV · M1]; back from A1 after "Sign in to join"; back from A3 once the address is confirmed.
- **To:** A3 after "Create account", where M2 goes out; A1 for "Sign in to join" and from the used state; the workspace's `start_route` after joining [0009 · C13].
- An invitation names one workspace (`core.invitation.workspace_id` [07b · 1]), so B4 is not part of this flow (A2-Q5, settled; 06 Q19).
- **Phase 3:** a Next.js page in `(auth)`. The invitation comes from `features/account/services/invitations-service.mock.ts`; the new account and the session come from the mock session service [06 §5].
- **When Keycloak serves the sign-in pages:** the card, the copy and the states stay; the copy moves to Keycloak message bundles [02 · P2; 0009 · C15]. How M1's link starts the flow, and how Keycloak creates the account, are 06 Q12. The invitation's details and the join stay with the CellScribe API, since Keycloak does not hold them.

## 4. Layout

- **Frame, card and footer as A1:** main `py-12 px-sign-in-inline`, centred; the card `max-w-sign-in-card p-8 gap-sign-in-card-gap rounded-sign-in-card`, a glass panel on the image and solid in Daylight; A1's footer row. No "or" divider and no company button.
- **Head:** Logo `lg`; h1 "Join {workspace}" in `text-page-title`; the line "{inviter} invited you as {role}." in `text-body text-text-muted`. Both wrap, never truncate.
- **Banner slot** under the head: the warning when signed in as another address; a critical banner when a request fails.
- **Body, by state:**
  - New account: `flex flex-col gap-4` with Field "Work email" (read-only), Field "Your name", Field "Password" with the show-password button and `PasswordRules` under it as its help, then Button primary `lg` touch block "Create account", then a centred `text-meta text-text-muted` line.
  - Existing account, signed out: one `text-body` line, then the primary button.
  - Signed in with the invited address: one `text-body` line, then the primary button.
  - Expired, used or not valid: the head carries the state's title and line; a primary button only where the state has an action.
- **Sizes from A1:** fields 66 (label 16, gap 6, input 44), form gap 16, card gap 22; the password input `pe-12` with IconButton `sm` at `end-input-action-offset`.
- **Loading:** Skeleton bars for the title and the line, three 66 px field blocks and a 44 px button block, inside the card [05 §11].
- **Ground:** as A1, media slot `ambient-auth`.

## 5. Components

- Kit: `AmbientBackground`, Card, Logo `lg`, Field, Input (touch, read-only, end action), IconButton `sm`, Button (primary `lg` touch block; secondary touch block), Banner `warning` and `critical`, Skeleton, Toast (on the next page). Approved (P57) with A1: `AuthShell`, `AuthCard`.
- Feature parts (inferred, `features/account/components/`): the invitation card per state and the account form. Copy: namespace `auth`.

Approved (P57):

| Name | Purpose | Variants | Extends |
| --- | --- | --- | --- |
| `PasswordRules` (`components/ui`) | The password rules as a live list beside the password field; A2, A5 and the Keycloak theme use it | each rule: not met (circle icon, Mist), met (check icon, `success`), failed after submit (cross icon, `critical`); always an icon plus words | Inputs board (help and error lines); Colour board status colours |

## 6. Data

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Inviter (confirmed) | string | — | display name, in the head's line | `POST /v1/invitations/preview` with `{ token }` → `inviter_name`, null when the CellScribe team sent it (inferred; P182, batch 5.8). Phase 3: `preview` on `invitations-service.mock.ts` | `features/account/mocks/invitations.fixtures.ts` · `invitationNew` |
| Workspace (confirmed) | string or null | — | the name set in B3; null for an organisation-admin invitation, whose head reads "Join {organisation}" from `organisation_name` and whose `role` is null too (P182, batch 5.8) | the same → `workspace_name`, `organisation_name`, `role` | `invitationNew` |
| Role (confirmed) | string | — | display text in the request's locale; shown, never compared [0009 · C13] | the same → `role` | `invitationNew` |
| Invited address (inferred: C4 checks it; WCAG 3.3.7) | string, email | — | read-only field | the same → `email` | `invitationNew` |
| Account exists (inferred) | boolean | — | picks the new-account or the existing-account state | the same → `account_exists` | `invitationExistingAccount` |
| Invitation state (inferred, [0009 · C4]) | problem type | — | picks the expired, used or not-valid state | problem+json from the preview or the accept: `/problems/invitation-expired` (410), `/problems/invitation-used` (409), `/problems/invitation-invalid` (404) | `invitationExpired`, `invitationUsed`; any other token is not valid |
| Your name (confirmed) | string | — | trimmed; required | Phase 3: `createAccount` on the mock session service (inferred). Keycloak: 06 Q12 | `invitationNew` |
| Password (confirmed) | string | — | masked; the rules checked as you type | as above | `lib/session/mocks/password-policy.fixtures.ts` · `passwordPolicy`, `commonPasswords` |
| Signed-in address (inferred, C4) | string, email | — | shown in two states | `/v1/me` · `user.email` [0009 · /v1/me] | `sign-in.fixtures.ts` · `signInAccounts.active` |
| Join result (inferred) | object: `joined` (`workspace` or `organisation`), `organisation_id`, `workspace_id` (null when the organisation was joined; batch 5.8) | — | opens that workspace's `start_route` from the refreshed `/v1/me` | `POST /v1/invitations/accept` with `{ token }`; `/problems/invitation-email-mismatch` (403) and `/problems/email-not-verified` (403) besides the three above | `invitationAccepted` |

- **Fixtures:** `invitationNew` (token `inv-new`): Layla Haddad, North region, Engineer, `sara.nasser@example.com`, no account. `invitationExistingAccount` (`inv-existing`): Layla Haddad, South region, Viewer, `muhammad.aziz@example.com`, an account. `invitationExpired` (`inv-expired`) and `invitationUsed` (`inv-used`); any other token reads as not valid.
- **The token** travels in the request body, never in an API URL, so it stays out of logs; the API keeps only its hash (`core.invitation.token_hash` [07b · 1]) (inferred). The page never shows it, and the referrer policy keeps it out of other sites' logs [06 §16].
- **Password rules** (approved, P45), shared with A5: at least 12 characters; not the email address; not on the list of common passwords; at most 128 characters. The first two are checked as you type; the list and the length are checked on save.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Create account | primary button, new-account state | Phase 3: the mock creates an unverified account for the invited address and opens A3, keeping this page as the way back. Keycloak: 06 Q12 | the token holder | none | A3 opens on "Check your email" | messages under the fields; banner "Couldn't create your account. Nothing was saved. Try again."; an address that gained an account meanwhile shows the existing-account state |
| Sign in to join | primary button, existing-account state | opens A1 with `returnTo=/invitations/{token}` | the token holder | none | A1 opens | — |
| Join the workspace | primary button, signed in with the invited address | `POST /v1/invitations/accept` with an `Idempotency-Key`; `core.accept_invitation(token_hash)` checks the address, its verification, use and expiry, then consumes the token and creates the membership in one step [0009 · C4]. `/v1/me` refreshes and the workspace's `start_route` opens | signed in, invited address, verified | none | toast on the next page: "You joined North region" | the state its problem type names (section 8); banner "Couldn't join the workspace. Try again." on a 5xx; the `Idempotency-Key` keeps a retry from joining twice |
| Sign out and continue | primary button, another-address state | signs out (Phase 3: the mock; Phase 6: the session handler) and reopens this page | the signed-in person | none | the page reloads, signed out | — |
| Show or hide the password | IconButton in the password field | as A1 | anyone | none | "Show password" or "Hide password", `aria-pressed` | — |
| Go to sign in | primary button, used state | opens A1 | anyone | none | A1 opens | — |
| Retry | secondary button, load error | repeats the preview | anyone | none | the invitation loads | the error state stays |

## 8. States

| State | When | Exact copy |
| --- | --- | --- |
| Loading | the preview runs; scenario slow | Skeleton in the card, `aria-busy="true"`; a visually hidden status reads "Loading the invitation" |
| Default: new account | a valid token, no account for the address; `/invitations/inv-new` | Title "Join North region". Line "Layla Haddad invited you as Engineer." Labels "Work email" (help "The invitation was sent here."), "Your name" and "Password". Rules "At least 12 characters" and "Not your email address". Button "Create account". Line under it: "Next, we'll send a link to confirm your email." |
| Existing account | `/invitations/inv-existing`, signed out | Title "Join South region". Line "Layla Haddad invited you as Viewer." Text "You already have a CellScribe account for muhammad.aziz@example.com." Button "Sign in to join" |
| Signed in with the invited address | back from A1 or A3 | Title and line as above. Text "You're signed in as {email}." Button "Join the workspace" |
| No permission: another address | signed in as another address; sign in as `signInAccounts.active`, then open `inv-new` | Warning banner: "This invitation is for sara.nasser@example.com, but you're signed in as muhammad.aziz@example.com." Button "Sign out and continue" |
| Address not verified | signed in, the address not verified; it cannot happen while Keycloak makes verification a required action | A3 opens (inferred) [0009 · C4] |
| Error: expired | `inv-expired`, or `/problems/invitation-expired` | Title "This invitation has expired". Line "Invitations last 7 days. Ask your admin to send a new one." |
| Error: already used | `inv-used`, or `/problems/invitation-used` | Title "This invitation was already used". Line "If you joined already, sign in to continue." Button "Go to sign in" |
| Error: not valid | any other token, a withdrawn invitation, or `/problems/invitation-invalid` | Title "This invitation link isn't valid". Line "Open the whole link from the email, or ask your admin for a new invitation." |
| Error: unavailable | the preview fails; scenario error | Critical icon, title "Couldn't load the invitation". Line: the shared cause line and "Nothing was lost." (06 §9), such as "The request timed out. Nothing was lost." Button "Retry" with its icon [Cards board] |
| Validation | submitting with a field missing or failing | "Enter your name". "Enter a password". "Choose a password that meets the rules", with the unmet rules marked. On save: "This password is too common. Choose another." or "Use 128 characters or fewer". Nothing typed is lost |
| Success | joined | the workspace's start page opens with the toast "You joined North region" |

Do not apply: Empty, Partial data, Not enough data, Stale, Waiting for approval, Offline. Scenarios empty, partial and no permission behave as default; the other-address state comes from the session, not a scenario.

## 9. Overlays and emails

- Opens no overlay.
- M1 brings the person here [INV · M1]. "Create account" leads to A3, which sends M2; Keycloak sends it once it serves A3 [0009 · C15].

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | As desktop: nothing outside the app frame changes (P156) |
| Desktop, 1280 and up | The card centred, 420 wide, as A1 |
| Laptop, 1024 to 1279 | The same |
| Tablet, 768 to 1023 | The same; the show-password button grows its hit area to 44 on touch screens [02 · DS5] |
| Phone, under 768 | Inline padding 16 [02 · DS4]; the card fills the width; the rules list wraps under the field; the ground shows the poster only [06 §11]; a long form scrolls and the card's top never clips (inferred) |

## 11. Motion

- No entrance motion; controls change colour at `--dur-fast` [05 §8]. A rule's icon and colour change at `--dur-fast`, with nothing else moving.
- Busy buttons spin their icon (`animate-spinner`); skeletons pulse (`animate-skeleton`).
- The ambient video as A1. Reduced motion: the poster, still icons, still skeletons, transitions at 0 s.

## 12. Accessibility

- Landmarks as A1: `main`, the card as a `section` labelled by its h1, the footer. Document title "Accept invitation · CellScribe", from the navigation entry [06 §3.1].
- One h1 per state. When the page settles into a state after loading, focus moves to the h1 (inferred).
- Work email: read-only with `autocomplete="username"`, so a password manager saves the right account. Your name: `autocomplete="name"`. Password: `autocomplete="new-password"`, paste allowed, the show-password toggle (WCAG 3.3.8) [DID · Accessibility].
- `PasswordRules` is a list tied to the password input with `aria-describedby`; each rule carries a hidden "met" or "not met". Typing announces nothing; one polite status says "All password rules met" when they are, and the unmet rules are announced on submit.
- The other-address banner is polite (`role="status"`); request failures use `role="alert"`. Field messages use `aria-describedby` and `aria-invalid`.
- Keyboard order: Work email (read-only, still focusable), Your name, Password, Show password, Create account. Enter submits.
- Focus ring, contrast, reduced transparency and solid surfaces as A1.

## 13. Acceptance criteria, tests and open questions

Acceptance criteria:
- AC1. `inv-new` shows Layla Haddad, North region and Engineer, and the invited address in a read-only field.
- AC2. The first two rules update as you type; "Create account" with an unmet rule shows the validation copy and keeps the name.
- AC3. "Create account" opens A3 for `sara.nasser@example.com`; after confirming, A2 shows "Join the workspace".
- AC4. "Join the workspace" sends one accept request with an `Idempotency-Key`, even on a double click; the start page of North region opens with the toast.
- AC5. `inv-existing` shows "Sign in to join"; after sign-in, A1 returns to A2.
- AC6. Signed in as another address, the warning shows; "Sign out and continue" reloads the page signed out.
- AC7. `inv-expired`, `inv-used` and an unknown token show their states with the exact copy.
- AC8. Each of the five problem types maps to its state.
- AC9. Scenario error shows the load error and Retry; scenario slow shows the skeleton.
- AC10. axe finds no serious or critical violation in either theme, in every state.
- AC11. At 390 there is no horizontal scroll.

Tests (titles carry the screen ID):
- Unit: "A2 shows who invited you, the workspace and the role" (AC1); "A2 checks the password rules as you type" (AC2); "A2 maps each invitation problem to its state" (AC8); "A2 shows the expired, used and not-valid states" (AC7); "A2 shows the load error and retries" (AC9).
- Flow: "A2 to A3: a new person creates an account, confirms the email and joins" (AC3, AC4); "A2 sends an existing account through A1 and back" (AC5); "A2 asks a person signed in as someone else to sign out" (AC6).
- Accessibility and visual: "A2 has no serious accessibility violations" (AC10); "A2 at 1920, 1440, 1280, 1024, 768 and 390" (AC11).

Open questions:

Approved by the user on 19 Nov 2026 (02 §12):
- A2-Q1 · Invitation lifetime (P45): 7 days.
- A2-Q2 · Password rules (P45): at least 12 characters, at most 128, not the email address, not on a common-password list; no character-type rules, no expiry; a customer's own policy on self-hosted realms.

Settled by ADR 0010 (20 Nov 2026):
- **A2-Q3 · ADR 0010 (07 §17 item 7):** the preview is a definer function by token hash, rate-limited before the lookup (10 a minute per address of origin), with `no-store` and no referrer; the inviter's name comes from a second narrow function shared with M1.
- **A2-Q4 · ADR 0010:** the function tells valid, expired, used and not valid apart, for the token holder only; the three states stand as specified.

For a later step:
- **06 Q12.** Once A2 to A5 and A7 are Keycloak pages, M1 needs a route that starts the invitation flow, and Keycloak must create the account: Phase 4, with P2's theme work.

Settled in the group review (main thread, 19 Nov 2026):
- A2-Q5: one invitation and one M1 per workspace, as `core.invitation` holds one workspace [07b · 1]; O12 creates one for each workspace chosen.

**Built in batch 3.2** (25 Nov 2026):

- The card is drawn by the server in its own chunk. Busy stays on until the next page, so a second press sends nothing.
- "Sign out and continue" uses the one sign-out (`lib/sign-out`), which clears drafts; if it fails: "Couldn't sign you out. Try again." in the banner slot (copy proposed, P186).
- Addresses are compared without case. A 401 on the join reads the page again, signed out.
- After a join, `/?notice=joined` opens by a full load, and the start page shows the toast of section 8. The page answers with `Referrer-Policy: no-referrer`.
- An invitation with no workspace is open: P182.
