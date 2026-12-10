# A9 · Page not found

## 1. Identity

| | |
| --- | --- |
| ID and name | A9 · Page not found |
| Route | None of its own. It renders in place, through `not-found.tsx` at the root and in each group, so the address stays visible [06b · A9; 06 §3.1, §3.3, §14]. Stays in Next.js [02 · P2] |
| Release | MVP (no flag) [INV · A9] |
| Label | inferred (the inventory tags it "MVP · inferred"). Its triggers and its one action are confirmed [INV · A9; 06 §3.3; 06b · A9]. The copy and the signed-out rules are inferred or proposed, as marked |
| Can see it | anyone. Signed in, it renders inside the app frame (C1). Signed out, see section 3 |
| Can act on it | anyone. "Go to Home" needs no capability |

## 2. Reference

Not designed. It renders in place with the full-page empty-state form [02 · P12; 05 §11 "Empty, full page"]: an icon in a tinted circle, a title, one line on why and the one action. Without a session it uses the card of A1 [patterns · A1; board a1-sign-in; screenshots `reference/screenshots/a1-sign-in--midnight.png` and `--daylight.png`].

## 3. Purpose, entry points and exits

Say that nothing is at this address, show the address, and lead the person back to the start page [INV · A9].

Shown for [06 §3.3, §6.2; F1; F4]:
- An address no route matches.
- A workspace in the path that is not a membership. The API answers 404 as well, and A9 does not tell a missing workspace from one the person may not see [0009 · C13].
- An organisation in the path that is absent from `/v1/me`.
- A route whose flag is off. Its navigation item is hidden too [F4].
- A 404 on a page's main data (`AppError.kind` is `not_found`) [06 §6.2]. A 404 on one part of a page is "no longer exists" in place, not A9.
- An email link to a workspace the person is not in [06 §3.4].

**Signed in:** A9 renders in the content column of the app frame, with the address unchanged. An unmatched address is caught by `app/not-found.tsx`, which sits outside the `(app)` layout, so how it gets the frame is open (A9-3).

**Signed out:** a route that is a signed-in page goes to sign-in first and comes back, so A9 does not show for a signed-in route with no session [06 §3.3]. A9 shows without a session only for an address that matches no route at all. Then there is no frame: it renders in the `(auth)` card layout, on the ambient ground, and "Go to Home" leads to `/`, which sends a signed-out person to sign-in (A1).

**Where "Go to Home" leads:** to `/`. For a signed-in person with a membership, `/` opens the last workspace (the cookie), if it is still a membership, else the first membership, at that workspace's `start_route` from `/v1/me`. The web does not work out the start page [06 §3.3; 0009 · C13]. With no membership: an organisation admin goes to B1; anyone else sees A8 naming their admin [06 §3.3; 02 · P30]. The label is "Go to Home" as the inventory says, though the start page is not always Home.

## 4. Layout

Signed in, inside the app frame (C1): the content column, up to 1180 wide, centred; no page header and no breadcrumbs.

| Part | Rule |
| --- | --- |
| Region | Centred, `pt-8` (32, `--spacing-8`, between page regions) from the top of the content (proposed placement, as A8) |
| Card | `Card`, `max-w-sign-in-card` (420, existing token; the width is **proposed**), padding 32, gap 22 |
| Content, in order | Icon circle (centred) · `h1` 600 20/28 · one 14/20 muted line, as A1's [patterns · A1] · the address row · `Button` primary, block, 44 high · with more than one membership, a tertiary "Choose a workspace" link |

Address row: a 12/16 label "Address you tried", then the path in `font-mono` 13/20, wrapped with `break-all`, at most three lines, with a tooltip for the whole value.

Signed out, without a frame: the A1 layout [patterns · A1], in A1's `AuthShell` and `AuthCard`, approved (P57): `main` centred, the A1 layout's padding, the card with the `Logo` lg (48) above the title in place of the circle, the A1 footer below.

## 5. Components

Kit components: `Card`, `Button` (primary, block, touch; tertiary), `Logo` (lg, signed-out form), `Tooltip`, `Link` [components]. The icon circle and the stack are `EmptyState`'s approved full-page form, drawn as in the A8 spec: the IconTile tokens with `rounded-full` [05 §11; 02 · P12]. The icon is lucide `search-x` at `size-icon-lg` (proposed choice). New components: none.

## 6. Data

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Address tried | text | — | The pathname, from the browser's location. The query string and fragment are left out, since links from emails carry tokens (**proposed**) [06 §3.4]. Shown in mono, up to three lines | None: the browser location | none; the e2e test opens `/w/ws_01/unknown` |
| Session status | `"ready"` or not | — | Chooses the frame or the card layout | Session store | `meFixtures.twoWorkspaces`; for the signed-out case `sessionFixtures.signedOut` in `lib/session/mocks/session.fixtures.ts` |
| Start route | text, a path | — | `me.workspaces[].start_route` of the last or first workspace, used by `/` | `GET /v1/me` through the session store; Phase 3 `lib/session/session-service.mock.ts` | `meFixtures.twoWorkspaces`, `meFixtures.noMembership`, `meFixtures.orgAdminNoMembership` |
| Last workspace | text, an ID | — | The cookie the workspace layout writes (path `/`, SameSite=Lax, the ID only) [06 §3.3] | cookie | `meFixtures.twoWorkspaces` with the cookie set to the second |
| Flag state | boolean | — | `me.workspaces[].flags` for a workspace route, `me.organisations[].flags` for an organisation one; decides A9 for a flag that is off | `GET /v1/me` | `meFixtures.mvpRelease` (a V1 route opened with the V1 flag off) |

Fixture files are in `lib/session/mocks/me.fixtures.ts` (**inferred** location: the mock session service is in `lib/`, which may not import features [06 §2.3]).

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Go to Home | Click or Enter on the primary button | Goes to `/` (a link, same tab). `/` opens the start page of the last or first workspace. Signed out: A1. No membership: B1 for an organisation admin, else A8 | anyone | none | The page changes | If `/v1/me` fails, `/` shows its own error state with "Retry" (the root page waits for `/v1/me`) [06 §3.3] |
| Choose a workspace | Click or Enter on the tertiary link, shown with more than one membership | Opens B4 at `/workspaces` (inferred: 06b lists A9 among B4's entry points [06b · B4]) | anyone signed in | none | The page changes | B4 shows its own error state |

## 8. States

Scenarios: the toolbar's default shows A9 for an unknown address. "Release MVP" shows it for a V1 route; "workspace" switching shows it for a non-member workspace.

| State | When | Exact copy |
| --- | --- | --- |
| Default | Any trigger in section 3 | Title "Page not found". Line "There is no page at this address, or it isn't available to you." Address row label "Address you tried". Button "Go to Home". With more than one membership, the link "Choose a workspace" |
| Signed out | No session and an address no route matches | The same copy, in the card layout with the logo. Button "Go to Home" |
| Loading | The session store is loading, so the layout is not known | Skeleton in the card's layout: a circle, a 24-high title, one 12-high line, a 40-high button. `aria-busy="true"` |
| Error | `/v1/me` fails while A9 needs it to choose the frame | A9 still shows, in the card layout. Nothing else changes; "Go to Home" retries through `/` |
| Not applicable | Empty, No permission, Partial data, Not enough data, Stale, Waiting for approval, Offline, Validation, Success | A9 is the answer to a missing address. A refusal is A8. It holds no list, no form and no approval |

The copy is the same whether the workspace does not exist or the person is not in it, so it leaks nothing [0009 · C13].

## 9. Overlays and emails

None opened. The frame's O1 stays available when signed in. No email is triggered.

## 10. Responsive behaviour

Padding follows the frame: 28 from 1280, 24 from 768, 16 below [02 · DS4]. Touch targets grow to 44 for coarse pointers [02 · DS5].

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | As desktop: the card stays centred in main (C1 §10, P156) |
| Desktop, 1280 and up | Full rail; the card is centred in the content column, 420 wide |
| Laptop, 1024 to 1279 | Icon rail (64); the same card |
| Tablet, 768 to 1023 | Menu sheet in place of the rail; the same card |
| Phone, under 768 | Bottom bar; the card fills the width minus 16 each side. The address wraps over at most three lines. Signed out: 48 block and 16 inline, as A1 below 768 |

## 11. Motion

- Signed in, it takes part in the page change: a fade with an 8 px rise at `--dur-panel` from `template.tsx`; the frame does not move [05 §8; 06 §4]. At the root, outside `template.tsx`, there is no page motion.
- Button hover uses `--dur-fast`. The skeleton pulses at 1.6 s.
- Reduced motion: a fade only; the skeleton is still. No list stagger. The signed-out layout keeps the poster on the ambient background.

## 12. Accessibility

- Focus moves to the `h1` (`tabindex="-1"`) when A9 renders in place; then Tab reaches "Go to Home". On a first load of an unmatched address the heading also takes focus.
- `main` holds the card. The icon is decorative; the title and line say the state in words.
- The address is plain text that a screen reader reads whole; the tooltip repeats it and opens on focus as well as hover.
- Document title "Page not found · CellScribe". The unmatched address returns HTTP 404 from Next.js; an in-place 404 from the API data renders with status 200 (nothing the web can change).
- Contrast AA in Midnight and Daylight; solid card in Daylight and with reduced transparency or "solid surfaces" (P43). Visible `--focus-ring` on the button.

## 13. Acceptance criteria, tests and open questions

| # | Criterion | Test |
| --- | --- | --- |
| 1 | An address no route matches shows A9 with the address and the address bar unchanged | "A9 shows the address that was tried" |
| 2 | A workspace that is not a membership shows A9, with the same copy as an unknown address | "A9 shows for a workspace that is not a membership" |
| 3 | An organisation absent from `/v1/me` shows A9 | "A9 shows for an organisation the person is not in" |
| 4 | A V1 route opened with its flag off shows A9, and its navigation item is hidden | "A9 shows for a route whose flag is off" |
| 5 | A 404 on a page's main data shows A9; a 404 on one part does not | "A9 shows on a 404 for the page's main data" |
| 6 | The query string and fragment are not shown | "A9 leaves the query string out of the address" |
| 7 | "Go to Home" opens the last workspace's `start_route` when it is a membership, else the first membership's | "A9 goes to the start page of the last workspace" · "A9 falls back to the first workspace" |
| 8 | With no membership "Go to Home" leads to B1 for an organisation admin and to A8 for anyone else | "A9 go to home with no membership" |
| 9 | Signed out, a signed-in route goes to sign-in first; an unmatched address shows A9 in the card layout | "A9 signed out shows the card layout" · "A9 sends a signed-in route to sign-in when signed out" |
| 10 | Focus lands on the `h1` | "A9 moves focus to the heading" |
| 11 | No axe violation (serious or critical) in both themes at the test widths | "A9 passes accessibility checks in both themes" |
| 12 | With more than one membership, "Choose a workspace" shows and opens B4; with one, it is absent | "A9 offers the workspace list with several memberships" |
| 13 | 1920, 1440, 1280, 1024, 768 and 390 behave as section 10 | Playwright: "A9 at the test widths" |

Open questions:
- **A9-3 · The frame around an unmatched address.** Now 06 Q23, settled at step 2.4 with the Next.js documentation check. `app/not-found.tsx` renders under the root layout, outside `(app)`, so the frame is not there by itself. Options:
  - (a) the root `not-found.tsx` reads the session store and draws `AppShell` for the last workspace;
  - (b) a catch-all route under each layout that calls `notFound()`, so the group's own `not-found.tsx` renders inside the frame, with the root one in the card layout;
  - (c) the card layout always.

  Recommendation: (b), checked against the documentation at step 2.4. Which rail a workspace that is not a membership shows joins 06 Q4.

Settled in the group review (main thread, 19 Nov 2026):
- A9-1: the pathname only, since email links carry tokens (inferred).
- A9-2: a tertiary "Choose a workspace" link with more than one membership, as 06b lists A9 among B4's entry points.
- A9-4: `EmptyState`'s full-page form with a proposed icon; no new component.
- A9-5: the inventory's label "Go to Home" stays.

**Built in batch 3.2** (25 Nov 2026):

- Checked in 3.2. The address row takes focus so its tooltip opens there (section 12); nothing differs.
