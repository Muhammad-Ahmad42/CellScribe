# B4 · Choose workspace

## 1. Identity

| | |
| --- | --- |
| ID and name | B4 · Choose workspace |
| Route | `/workspaces`, group `(setup)` [06b · B4]. The route is inferred [06b · Rules] |
| Release | MVP (no flag) [INV · B4; 06b · B4] |
| Label | inferred (the inventory tags it "MVP · inferred"). The content and the action are confirmed [INV · B4]. Its entry points answer 06 Q19 (section 3) |
| Can see it | anyone signed in [06b · B4]. Signed out, the person goes to sign-in and returns here |
| Can act on it | "Open a workspace": anyone signed in, for each of their memberships |

## 2. Reference

Not designed. It follows "Sign-in and setup · A1 Sign in" [patterns · A1; board a1-sign-in]: a card on the image ground, the logo with a title and a line, then the content, and the footer row. Screenshots of the model: `reference/screenshots/a1-sign-in--midnight.png` and `reference/screenshots/a1-sign-in--daylight.png`. Rows follow the menu items of the Navigation board (the switcher, O1).

## 3. Purpose, entry points and exits

List the workspaces the person belongs to, their role in each and the last one they visited, and open the one they choose [INV · B4].

B4 is never where `/` lands [F1; 06b · B4]. Entry points, which answer 06 Q19 [06b · B4]:
- O1, the workspace switcher.
- A8, "Switch workspace".
- A9, "Choose a workspace", shown with more than one membership.
- A direct visit to `/workspaces`.

Exit: choosing a row goes to that workspace's `start_route` [06 §3.3; 0009 · C13]. The workspace layout then writes the last-workspace cookie [06 §3.3].

`workspaces[]` lists memberships only. An organisation admin who is not a member of a workspace does not see it here; they see it in I1 and I2 [0009 · C4; 06b · I1].

## 4. Layout

Group `(setup)`: the same layout as `(auth)`, on the ambient ground [06 §3.1]. No app frame, so no rail and no user menu.

| Part | Rule |
| --- | --- |
| Page | A column on the image; `main` centres the card, padding 48 block and 20 inline (16 inline below 768, as A1) [patterns · A1] |
| Card | `Card`, `max-w-sign-in-card` (420) as A1 (a wider card is not proposed), padding 32, gap 22, radius 20 |
| Footer | The A1 footer row, 24 from the bottom |

Card, in order:
1. Header, centred, gap 14: `Logo` lg (48), the title (`h1`, 600 20/28), one 14/20 muted line.
2. The list: a `ul` of rows, 8 apart. The page scrolls when the list is long; the list has no inner scroll and no paging, since `/v1/me` is not paged.
3. When the person is an organisation admin with no memberships, the empty state's button (section 8).
4. A tertiary "Sign out" link, centred, 12/16 (inferred: there is no frame, so no user menu).

Row (a link, 44 high at least, `ChoiceRow`, approved (P57) in section 5), gap 10 between parts:
- Start: the workspace's `WorkspaceButton` mark (initials in a circle, `size-ws-mark`).
- Middle, two lines: the name (600 14/20, one line, truncated with a tooltip) and the role (400 13/20 `text-text-muted`, display text).
- End: a `Pill` neutral "Last visited" on the one row whose ID is in the cookie, then a trailing chevron.

Order: as `/v1/me` returns the list. The web does not sort it (inferred: no source sets a sort).

## 5. Components

Kit components: `Card`, `Logo` (lg), `Button` (tertiary), `Pill` (neutral), `Link`, `Tooltip`, `LoadingState` / `Skeleton`, `ErrorState`, `EmptyState` (card form), `Banner`, and the `WorkspaceButton` mark [components · Cards, Feedback; 05 §10]. The frame and card are A1's `AuthShell` and `AuthCard`, approved (P57).

Approved (P57):
- **ChoiceRow** (`components/ui`). Purpose: a full-width link row that names one choice, with a start mark, a title, a second line, an optional pill and a trailing chevron. Variants: `default`; `current` (a `primary-soft` fill with `aria-current`). States: hover `bg-primary-soft`, focus ring, pressed. Minimum height `h-control-touch` (44) on all pointers. Extends the Navigation board's `cs-menu-item` (O1 lists the same workspaces and may share it) and the Buttons board's secondary button.

## 6. Data

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Workspaces | array of `{ id, organisation_id, name, time_zone, role, capabilities[], flags, start_route }` | — | One row each, in the order returned. Only `id`, `name`, `role` and `start_route` are used | `GET /v1/me` `workspaces[]`, through the session store; Phase 3 `lib/session/session-service.mock.ts` [0009 · /v1/me] | `meFixtures.twoWorkspaces`, `meFixtures.oneWorkspace`, `meFixtures.manyWorkspaces` (generated on the fixed seed, about 25 rows, [06 §7]), `meFixtures.noMembership`, `meFixtures.orgAdminNoMembership` in `lib/session/mocks/me.fixtures.ts` (**inferred** location: `lib/` may not import features [06 §2.3]) |
| Name | text | — | Truncated with a tooltip [MP 7] | as above | as above |
| Role | text | — | Display text in the request's locale, such as "Reviewer". Never compared [0009 · C13] | as above | as above |
| Start route | text, a path | — | The row's link target. Computed by the API; the web does not work it out [0009 · C13] | as above | as above |
| Last visited | text, an ID | — | The ID in the last-workspace cookie (path `/`, SameSite=Lax, the ID only, written by the workspace layout) [06 §3.3]. The pill shows only when it matches a row. Cookie missing or not a membership: no pill | cookie | `meFixtures.twoWorkspaces` with the cookie set to the second |
| Organisation admin | boolean | — | `me.organisations[].is_admin`, with `workspaces.read` (org) from `me.organisations[].capabilities`, to show the empty state's button | `GET /v1/me` | `meFixtures.orgAdminNoMembership` |

Times: none are shown, so no time zone is named; the `time_zone` field is not used. Missing role text: the second line is left out, never replaced with a guess.

The `workspaces` feature owns the screen (folder `workspaces`, copy namespace `setup`) [06 §2.2]. It reads the session store through `useMe`; it has no store or service of its own, since `/v1/me` belongs to the root session store [06 §5]. The cookie is read through a helper in `lib/session`.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Open a workspace | Click or Enter on a row | Loads the row's `start_route` with a full document load, as O1 does [06b · O1; ADR 0004]. The workspace layout writes the cookie | anyone signed in, for their memberships | none | The page changes | If the person no longer belongs, the workspace layout shows A9 (the API answers 404). A 401 shows A6 |
| Manage workspaces (empty state, organisation admin) | Click on the button | Opens I1 at `/org/[organisationId]/workspaces` (**inferred**: it is the one page where a non-member admin sees a workspace [0009 · C4]) | `workspaces.read` (org) | none | The page changes | The usual guard: A8 if the capability is missing |
| Retry | Click on "Retry" in the error state | Reloads `/v1/me` | anyone signed in | none | The list appears | The error state stays; the trace ID is shown |
| Sign out | Click on the link | Calls the session sign-out handler (06 §3.1) and opens A1 (inferred: a page with no frame needs a way to sign out) | anyone signed in | none | A1 shows | A critical banner "Couldn't sign you out. Try again." |

## 8. States

Scenarios (06 §7, §13): default, `meFixtures.twoWorkspaces`; empty, `meFixtures.noMembership`; error; slow; no permission is not applicable.

| State | When | Exact copy |
| --- | --- | --- |
| Default | One or more memberships | Title "Choose a workspace". Line "Open the workspace you want to work in." Rows as in section 4. Pill "Last visited" |
| One workspace | Exactly one membership | The same page with one row. The page does not skip ahead: B4 is never an automatic redirect [F1] |
| Loading | `/v1/me` is loading, or the page is slow | The title and line stay. Three skeleton rows, 44 high, in the list's layout, `aria-busy="true"` |
| Empty | No membership, not an organisation admin | Card empty state. Title "You're not in a workspace yet". Line "Ask your admin to add you to one." No button |
| Empty, organisation admin | No membership, and `workspaces.read` (org) | Title "You're not in a workspace yet". Line "You can see your organisation's workspaces and add yourself to one." Button "Manage workspaces" (**inferred**; B4-3) |
| Error | `/v1/me` fails, a time-out, the network, a 5xx | Title "Couldn't load your workspaces". Line: the shared cause line and "Nothing was lost." (06 §9), such as "The request timed out. Nothing was lost." Reference line "Reference {traceId}" when there is one. Button "Retry" |
| Session ended | A 401 | A6 replaces the page, with `returnTo=/workspaces` |
| Not applicable | No permission, Partial data, Not enough data, Stale, Waiting for approval, Offline, Validation, Success | Anyone signed in may open it; it has no form or approval; choosing a row leaves the page |

## 9. Overlays and emails

None opened. O1 is not part of this layout (there is no frame). No email.

## 10. Responsive behaviour

The page follows A1's card layout: 48 block padding, and 20 inline from 768 and 16 below [A1 · section 10; 02 · DS4]. The 28/24/16 padding is for app pages [02 · DS4]. Rows are 44 high at all widths and the hit area stays 44 for coarse pointers [02 · DS5].

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | As desktop: nothing outside the app frame changes (P156) |
| Desktop, 1280 and up | Card 420 wide, centred. Test widths 1440 and 1280 |
| Laptop, 1024 to 1279 | Same |
| Tablet, 768 to 1023 | Same |
| Phone, under 768 | Card fills the width minus 16 each side. Name and role truncate to one line each; the pill stays. A long list scrolls with the page. Ambient background shows its poster alone. Test width 390 |

## 11. Motion

- None of its own. Row hover and press use `--dur-fast`. The skeleton pulses at 1.6 s [05 §8].
- Opening a workspace is a full document load, so no page-change motion runs.
- The ambient background is the `(setup)` layout's: poster first, paused for reduced motion, hidden tabs and data saver [06 §11].
- Reduced motion: the skeleton is still; nothing else changes. No list stagger.

## 12. Accessibility

- Landmarks: `main` holds a `section` labelled by the `h1`; the footer is `footer`. The list is a `ul` with one link per row, named "{name}, {role}" and, on the last visited one, "{name}, {role}, last visited".
- Focus: on arrival by navigation it moves to the `h1`. Tab order: the rows in order, then "Manage workspaces" or "Sign out", then the footer links. Enter opens a row.
- `aria-busy` on the list while loading. The error state is `role="alert"`.
- The "Last visited" pill carries a word, not colour alone. Truncated names show a tooltip on focus as well as hover.
- Contrast AA in Midnight and Daylight; solid card with reduced transparency and the "solid surfaces" setting (P43); visible `--focus-ring` on every row.
- Document title "Choose workspace · CellScribe" from the navigation entry.

## 13. Acceptance criteria, tests and open questions

| # | Criterion | Test |
| --- | --- | --- |
| 1 | The page lists every membership with its name and role, in the order returned | "B4 lists the workspaces and the role in each" |
| 2 | The row whose ID is in the cookie shows "Last visited"; a missing or unknown cookie shows none | "B4 marks the last workspace visited" |
| 3 | Choosing a row goes to its `start_route` | "B4 opens a workspace at its start route" |
| 4 | An organisation admin who is not a member does not see that workspace | "B4 lists memberships only" |
| 5 | With one membership B4 still shows the row and does not redirect | "B4 shows a single workspace without redirecting" |
| 6 | No membership shows the empty copy; an organisation admin also gets "Manage workspaces" to I1 | "B4 empty state for a person with no membership" |
| 7 | The scenarios slow and error show the skeleton and the error copy, and Retry reloads | "B4 shows loading and error states" |
| 8 | A 401 shows A6 with `returnTo=/workspaces`; no session goes to sign-in and back | "B4 returns after session expiry" |
| 9 | Role text is shown and never compared: an unknown string shows as given | "B4 shows the role as display text" |
| 10 | O1, A8 and A9 reach B4 | "B4 opens from the switcher, access denied and page not found" |
| 11 | A long name truncates with a tooltip; 25 rows scroll with the page at 390 | "B4 holds its layout at the test widths" |
| 12 | No axe violation (serious or critical) in both themes | "B4 passes accessibility checks in both themes" |

Approved by the user on 19 Nov 2026 (02 §12):
- B4-5 · `ChoiceRow` (P57): approved.

Settled in the group review (main thread, 19 Nov 2026):
- B4-1: the entry points answer 06 Q19: O1, A8 and A9. A2 never leads here, since an invitation names one workspace (A2-Q5, settled).
- B4-2: a "Sign out" link, since the page has no frame (inferred).
- B4-3: an organisation admin with no membership gets "Manage workspaces", which opens I1, where they can assign themselves as a workspace admin [0009 · C4].
- B4-4: one flat list in the order returned. Grouping or search waits until the first MSP's real counts are known.

**Built in batch 3.2** (25 Nov 2026):

- A row's accessible name is its text ("North region Manager"), since a name that differs from the text fails Label in Name. A click with Ctrl, Cmd, Shift or Alt opens the link as the browser does.
