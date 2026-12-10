# B1 · Welcome

Step 1C · 19 Nov 2026. Sources in brackets use the tags of 06, line 5. **Inferred** and **proposed** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | B1 · Welcome |
| Route | `/org/[organisationId]/setup`, route group `(setup)`, the sign-in layout [06b · B1; 06 §3.1] |
| Release | MVP (no flag) |
| Label | inferred [INV · B1]: the organisation exists before anyone signs in, so its first admin needs a place to start [02 · P30]. The "organisation already has workspaces" state is inferred (Q1, settled) |
| Can see it | `organisations.manage` (org): Organisation admin [07b · 4]. The web reads the capability, never the role [0009 · C13] |
| Can act on it | Start setup: `organisations.manage` (org), Organisation admin. Sign out: anyone signed in |

## 2. Reference

Not designed. It follows "Sign-in and setup · A1 Sign in" [patterns · A1]: board `reference/extracted/boards/a1-sign-in.html`, screenshots `reference/screenshots/a1-sign-in--midnight.png` and `reference/screenshots/a1-sign-in--daylight.png`. The list of steps ahead is the approved Timeline, drawn on F5 [05 §10.1; board f5-reply-review]. The page frame and card are those of the A1 spec, shared with B4.

## 3. Purpose, entry points and exits

Greet the organisation's first admin and show the setup steps ahead, so they can start.

- **Who arrives.** The CellScribe team created the organisation and invited its first admin with the command-line tool through `cs_operator`, or the install script did so when self-hosted [02 · P30; 07 §2]. That admin joined through the invitation email and Accept invitation [INV · M1, A2].
- **Entry points.** `/` for an organisation admin with no workspace membership [06 §3.3; 0009 · C4]; A1 after sign-in, through `/` [A1 · section 3]; the address typed or bookmarked.
- **Exits.** "Start setup" opens Organisation details (B2) [06b · B2]. "Sign out" opens Sign in (A1). With Q1 (a), "Manage workspaces" opens Workspaces (I1), as B4's empty state does.
- Anyone without `organisations.manage` sees Access denied (A8) in place, naming their admin [06 §3.3]. An organisation absent from `/v1/me` shows Page not found (A9) [06 §3.3].

## 4. Layout

The A1 layout, unchanged [patterns · A1; A1 · section 4]:

- **Page.** A column on the ground; `main` centres one card, padding 48 × 20 (`py-12 px-sign-in-inline`); the footer row 24 from the bottom.
- **Card.** At most 420 wide (`max-w-sign-in-card`), padding 32 (`p-8`), gap 22 (`gap-sign-in-card-gap`), radius 20 (`rounded-sign-in-card`). In order:
  1. Head, centred, gap 14 (`gap-sign-in-head`): the large logo (48), the title (`text-page-title`), one line (`text-body`, Mist).
  2. Steps ahead: a Timeline of three steps, each a title (`text-secondary-strong`) and a Mist line (`text-secondary`).
  3. The primary button, full width, 44 high (`h-control-touch`, `text-sign-in-action`), as A1's "Sign in".
  4. A tertiary "Sign out", centred, 12/16, where B4 places it [B4 · section 4; settled B4-2].
- **Footer.** The layout's footer row with A1's links (A1-Q1), without A1's "Invitation only" line, which speaks to people who are signed out (**proposed**).
- **Ground.** As A1: Midnight on the ambient ground with the card as a glass panel; Daylight, reduced transparency and the "solid surfaces" setting give a solid card [05 §7; 02 · P43]. Video only as the media plan allows, poster first (A1-Q2) [MP 8.3; 06 §11].

## 5. Components

- Kit: Card (sign-in form), Logo (lg), Timeline (approved, P14), Button (primary, touch size, block; tertiary), Banner (critical), Skeleton, ErrorState, AmbientBackground.
- The page frame and card are A1's `AuthShell` and `AuthCard` (`components/layout`), shared by `(auth)` and `(setup)`, approved (P57) [A1 · section 5]. Without them, the same parts are composed from Card's sign-in form. No new component here.
- Code home: feature `workspaces` [06 §2.2], `components/welcome-card.tsx` and `components/setup-steps-ahead.tsx`; the route file only composes [MP 6.3]. Copy in the `setup` namespace, `messages/en/setup.json` [06 §12].

## 6. Data

The step list is copy from the message file, not data.

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Display name | string | — | as given, in the title | `GET /v1/me` → `user.display_name` [DID · Endpoints; 0009 · /v1/me] | `lib/session/mocks/me.fixtures.ts` · `meFixtures.orgAdminNoMembership` (the location B4 and C1 use) |
| Organisation name | string | — | in the line under the title | `GET /v1/me` → `organisations[].name`, the one in the path | `meFixtures.orgAdminNoMembership` ("Sample Telecom") |
| Organisation capabilities | string[] | — | gate only | `GET /v1/me` → `organisations[].capabilities` holds `organisations.manage` | `meFixtures.orgAdminNoMembership`; `meFixtures.noMembership` reaches A8 |
| Workspaces in the organisation (Q1 (a) only) | integer | workspaces | ICU plural in the Q1 line | `GET /v1/organisations/{organisationId}` → `workspace_count` (**inferred**; B2's read) | `features/workspaces/mocks/organisation.fixtures.ts` · `organisationProvisioned` (0), `organisationWithWorkspaces` (2) |

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Start setup | Primary "Start setup" [INV · B1] | Opens B2 through `hrefFor` (client navigation) | `organisations.manage` (org) | none | B2 opens; its title becomes the document title | — (navigation only) |
| Sign out | Tertiary "Sign out" | Ends the session through the session handler, then A1 [ADR 0005] | signed in | none | A1 opens | Critical banner "Couldn't sign you out. Try again.", as B4 |
| Manage workspaces (Q1 (a) only) | Tertiary "Manage workspaces" | Opens I1 | `workspaces.read` (org) | none | I1 opens | — |

## 8. States

| State | When | Exact copy |
| --- | --- | --- |
| Default | an organisation admin with no membership (default scenario) | Title "Welcome, {displayName}". Line "Set up CellScribe for {organisationName}." Steps: 1 "Organisation details" · "Name, type and country"; 2 "Create a workspace" · "Operator, region, time zone and mailbox address"; 3 "Setup checklist" · "Connect data, upload a first file, set the schedule and invite your team". Button "Start setup". Tertiary "Sign out" |
| Loading | `/v1/me` is not yet in the session store (slow scenario) | The card in skeleton: a 48 square, a 24 and a 12 line, three step rows of two 12 lines, a 44 block; `aria-busy="true"`; no copy |
| Error | `/v1/me` fails (error scenario on the session); `(setup)/error.tsx` shows it in the card [06 §14] | Critical icon and "Couldn't load your account" · the shared cause line and "Nothing was lost." (06 §9), such as "The request timed out. Nothing was lost." · "Retry" |
| No permission | `organisations.manage` missing (no-permission scenario, or `meFixtures.noMembership`) | Access denied (A8) in place, with A8's copy naming the admin [06 §3.3] |
| Organisation already set up (Q1, settled) | `workspace_count` above 0 for an admin with no membership | Under the steps, one Mist line: "{organisationName} already has {count, plural, one {# workspace} other {# workspaces}}. You can see them and add yourself to one." and a tertiary "Manage workspaces" (B4's words) |
| Success | — | Not a state of its own: "Start setup" opens B2 |

Empty, Partial data, Not enough data, Stale, Waiting for approval, Offline and Validation do not apply: B1 holds no list, figures, data age, approval or form.

## 9. Overlays and emails

- O14 Session ending, mounted at the root over every signed-in page [06 §4; INV · O14].
- No other overlay: the `(setup)` layout has no top bar, so O1 to O4 are absent.
- No email is sent from B1. M1 brought the admin to A2 before [INV · M1].

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | As desktop: nothing outside the app frame changes (P156) |
| Desktop, 1280 and up | The card centred at 420, as A1 at 1440 |
| Laptop, 1024 to 1279 | The same |
| Tablet, 768 to 1023 | The same, centred; touch targets grow to 44 for coarse pointers [02 · DS5] |
| Phone, under 768 | The card fills the width inside the layout's inline padding (A1's spec gives 16 under 768) and keeps its padding 32; the Timeline stays vertical; the button stays full width at 44; the footer wraps; the ground shows the poster, never the video [MP 8.3] |

## 11. Motion

- The card appears without motion: like `(auth)`, `(setup)` has no page-change preset, which 06 §4 sets on the workspace layout only [A1 · section 11].
- Button hover and press colours over `--dur-fast`. Skeletons pulse (1.6 s) and hold still under reduced motion.
- The ambient video, if the media plan allows it, is the only loop and is allowed on sign-in and setup [MP 8.1]; it pauses for reduced motion, hidden tabs and data saver.
- No list stagger [02 · P42]. Nothing else moves.

## 12. Accessibility

- Landmarks: `main` holds the card, a `section` labelled by the title; the footer is `contentinfo`. Document title "Welcome", from the navigation entry [06 §3.2].
- The title is the page's only `h1`. The steps are an ordered list named "Setup steps"; the first item carries `aria-current="step"`; the dots are decorative.
- Keyboard: "Start setup" first, then "Sign out", then the footer links; Enter and Space work. The `--focus-ring` shows on each (2 px, offset 2).
- WCAG 2.2 AA in Midnight and Daylight: Mist text keeps 5.2:1 or more on glass [05 §7]. Targets are 44 high on touch screens.
- The video is decorative (`aria-hidden`, no audio track) and never carries text [MP 8.3].

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | The title names the admin and the line names the organisation from `/v1/me` | "B1 greets the admin and names the organisation" |
| 2 | Three steps show in order, the first marked current | "B1 lists the three setup steps with the first current" |
| 3 | "Start setup" opens B2 | Playwright: "B1 opens Organisation details from Start setup" |
| 4 | `/` opens B1 for an organisation admin with no membership | Playwright: "B1 opens from the root for a first admin" |
| 5 | Without `organisations.manage`, A8 renders in place and the address stays | Playwright: "B1 shows Access denied without organisations.manage" |
| 6 | "Sign out" ends the session and opens A1 | Playwright: "B1 signs out to Sign in" |
| 7 | A failed `/v1/me` shows the error copy and Retry reloads it | "B1 shows the error state and retries" |
| 8 | No serious or critical axe violation in Midnight and Daylight at 1440 and 390 | Playwright: "B1 passes accessibility checks in both themes" |
| 9 | 1920, 1440, 1280, 1024, 768 and 390 behave as section 10 | Playwright: "B1 at the test widths" |

**Open questions**

Settled in the group review (main thread, 19 Nov 2026):

- Q1: B1 shows the count and "Manage workspaces", as written; `workspace_count` is fixed with the contract at step 2.5 (inferred).
- Q2: signed-in setup pages leave out A1's "Invitation only" line and keep its links; B4 does the same.
