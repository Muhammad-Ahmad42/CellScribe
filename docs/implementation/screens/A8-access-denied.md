# A8 · Access denied

## 1. Identity

| | |
| --- | --- |
| ID and name | A8 · Access denied |
| Route | None of its own. It renders in place, at the address asked for, in any group, and stays in Next.js [06b · A8; 06 §3.3; 02 · P2] |
| Release | MVP (no flag) [INV · A8] |
| Label | inferred (the inventory tags it "MVP · inferred"). The triggers, `required_roles` and the two actions are confirmed [INV · A8; 06 §3.3, §6.2, §8; 0009 · C13]. "Request access" is not in the MVP (P46); where the admin's name comes from is open (section 13) |
| Can see it | anyone signed in who is refused. Signed out, the person goes to sign-in first and A8 never shows [06 §3.3] |
| Can act on it | Request access: not in the MVP (P46). "Switch workspace": anyone signed in with at least one membership |

## 2. Reference

Not designed. It renders in place with the full-page empty-state form [02 · P12; 05 §11 "Empty, full page"]: an icon in a tinted circle, a title, one line on why, and the actions. It stands in the content column of the app frame [patterns · shell]. The card around it follows the A1 card [patterns · A1]. The no-membership variant at `/` has no frame (section 4).

A disabled action with its reason is the no-permission form for an action, not A8 [06 §8; INV · States]. A view-only page uses `ViewOnlyBanner`, not A8.

## 3. Purpose, entry points and exits

Say that the person may not open this page or this workspace, which role it needs, and who to ask [INV · A8].

Shown for [06 §3.3, §6.2, §8]:
- A route the person's capabilities do not allow (the navigation guard, `capability` of the entry, read in the entry's scope).
- A 403 on the page's main data (`AppError.kind` is `permission`; the interceptor refreshes `/v1/me`).
- `/w/[workspaceId]` when no part of Home is allowed and Home is itself the start route (inferred, 06 §3.3).
- `/` for a person with no membership who is not an organisation admin. The admin of an organisation goes to first-time setup (B1) instead [06 §3.3; 02 · P30; 0009 · C4].
- A link from an email without the capability [06 §3.4].

Not shown for a workspace that is not a membership, an organisation absent from `/v1/me`, an unknown address or a flag that is off. The API answers 404 to a non-member, so that is A9 [0009 · C13; 06 §3.3].

Exits: "Switch workspace" opens Choose workspace (B4). Request access is not in the MVP (P46). The rail, O1 and the rest of the frame stay usable.

## 4. Layout

Inside the app frame (C1), in the content column, up to 1180 wide, centred [patterns · shell]. The frame is specified elsewhere: "the app frame (C1)". There is no page header and no breadcrumbs. The frame shows the current workspace as usual.

| Part | Rule |
| --- | --- |
| Region | Centred horizontally, `pt-8` (32, `--spacing-8`, between page regions) from the top of the content (proposed placement) |
| Card | `Card`, `max-w-sign-in-card` (420, the existing token; the width is **proposed**), padding 32, gap 22 |
| Content, in order | Icon circle (centred) · `h1` 600 20/28 · one 14/20 muted line, as A1's [patterns · A1] · the admin line · the actions, stacked and full width |

Variant at `/` with no membership: there is no workspace to build a frame from. It uses the card layout of `(setup)` on the ambient ground, with the A1 footer [06 §3.1]. The frame and card are A1's `AuthShell` and `AuthCard`, approved (P57). Whether that is right is A8-5.

## 5. Components

Kit components: `Card`, `Button` (primary, secondary, block), `Link`, `Tooltip`, `LoadingState` (skeleton), `EmptyState` [components · Feedback; 05 §10].

New components: none. The card holds `EmptyState` in its full-page form, already approved: an icon in a tinted circle, a title, one line on why and the actions [05 §11; 02 · P12]. The circle reuses the IconTile tokens (`size-icon-tile`, `bg-icon-tile`) with `rounded-full`, and the icon is `size-icon-lg`, so no new value is added [05 §10.1]. A8's icon is lucide `lock` (proposed choice). A9 uses the same form.

`NoPermission` in the kit's feedback row [05 §10] draws A8 from props. It is a kit composition in `components/feedback`, driven by `config/` and `lib/session`, as O4, O13 and O14 are [06 §2.2].

## 6. Data

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Page title | text | — | The `title` of the navigation entry for the address, such as "Approvals". No entry: "this page" | `config/navigation.ts` | none |
| Scope name | text | — | `me.workspaces[].name`, or `me.organisations[].name` on an organisation page. Truncated with a tooltip [MP 7] | `GET /v1/me` through the session store; Phase 3 `lib/session/session-service.mock.ts` | `meFixtures.engineerNoApprovals` in `lib/session/mocks/me.fixtures.ts` (inferred location: `lib/` never imports a feature [06 §2.3]) |
| `required_roles` | array of text | — | Display text in the request's locale, returned to members only [0009 · C13]. Joined with commas. Never compared. **Where the web gets it for a route the guard blocks is open (A8-3)**. For a 403 it is read from the answer | Not in the published `/v1/me` shape. Open | `problemFixtures.forbidden` (with roles) and `problemFixtures.forbiddenNoRoles` in `lib/mock/problem.fixtures.ts` (**inferred** location) |
| Admin name | text | — | **Open (A8-1).** No source gives a field or an endpoint that names a person's admin | Open | open |
| Memberships | number | count | `me.workspaces.length`; decides whether "Switch workspace" shows | `GET /v1/me` | `meFixtures.noMembership`, `meFixtures.twoWorkspaces` |
| Organisation admin | boolean | — | `me.organisations[].is_admin`, to choose B1 over A8 at `/` [06 §3.3]. A flag from the API, not a role comparison | `GET /v1/me` | `meFixtures.orgAdminNoMembership` |
| Trace ID | text | — | `AppError.traceId`, shown only on the Error line | the 403 problem+json | `problemFixtures.forbidden` |

Times are not shown. The web never maps capabilities to roles [0009 · C13].

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Request access | Click or Enter on the primary button | Not in the MVP (P46); backlog B26. The button is not built and the slot stays empty; "Switch workspace" is the primary action | Anyone refused | none | — | — |
| Switch workspace | Click or Enter on the secondary button | Opens B4 at `/workspaces` [06b · B4]. Shown only when the person has at least one membership (inferred: otherwise there is nothing to open) | Anyone signed in | none | The page changes | If `/v1/me` is missing, B4 shows its own error state |
| See what each role can do | Click or Enter on the tertiary sm link under the actions | Opens Roles and permissions (J4) for the organisation in the path, or the current workspace's organisation [06b · J4] | Everyone in the organisation, read only (approved, P76); not shown on the no-membership page | none | J4 opens | — |

The frame's workspace button (O1) also works on this page.

## 8. States

Scenario: **no permission** reaches A8 in every feature (06 §7, §13). The toolbar's role presets and `problemFixtures.forbidden` give the route and 403 variants.

| State | When | Exact copy |
| --- | --- | --- |
| No permission, workspace page, roles known | The guard or a 403, and `required_roles` is available | Title "You can't open this page". Line "Opening {page} needs the {roles} role in {workspace}." For several roles: "Opening {page} needs one of these roles in {workspace}: {roles}." Admin line "Ask {admin} to give you access." Button "Switch workspace" |
| No permission, organisation page | The page is under `/org/[organisationId]` | The same, with "{organisation}" in place of the workspace |
| No permission, roles or admin unknown | `required_roles` or the admin name is not available (06 Q21, Q22) | Title "You can't open this page". Line "You don't have access to {page} in {workspace}." Admin line "Ask your admin to give you access." |
| No permission, no membership | `/` with no membership, not an organisation admin | Title "You're not in a workspace yet". Line "Your account isn't in any workspace." Admin line "Ask {admin} to add you." Without the admin name: "Ask your admin to add you." No "Switch workspace"; a tertiary "Sign out" link instead (inferred: a page with no frame needs a way to sign out) |
| Loading | `/v1/me` is still loading, so the guard cannot decide | Skeleton in the card's layout: a circle, a 24-high title, two 12-high lines, a 40-high button. `aria-busy="true"`. No copy |
| Error | `/v1/me` fails to load and the page cannot tell what is allowed | The frame's error state: title "Couldn't check your access", then the shared cause line and "Nothing was lost." (06 §9), such as "The request timed out. Nothing was lost.", and "Retry" |
| Not applicable | Empty, Partial data, Not enough data, Stale, Waiting for approval, Offline, Validation, Success | A8 holds no list, forms or approvals; it leads away |

Request access is not in the MVP (P46), so it has no feedback copy.

## 9. Overlays and emails

Overlay O1 (workspace switcher) stays available from the frame. A8 opens no overlay. No email is triggered; Request access is not in the MVP (P46).

## 10. Responsive behaviour

Padding follows the frame: 28 from 1280, 24 from 768, 16 below [02 · DS4]. Touch targets grow to 44 for coarse pointers [02 · DS5]; the buttons are 44 high.

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | As desktop: the card stays centred in main (C1 §10, P156) |
| Desktop, 1280 and up | Full rail; the card is centred in the content column, 420 wide |
| Laptop, 1024 to 1279 | Icon rail (64); the same card |
| Tablet, 768 to 1023 | Menu sheet in place of the rail; the same card |
| Phone, under 768 | Bottom bar; the card fills the width minus 16 each side, buttons stacked and full width. The no-membership variant uses the `(setup)` layout, padding 48 block and 16 inline, as A1 below 768 |

## 11. Motion

- In the frame it takes part in the page change: a fade with an 8 px rise at `--dur-panel`, from `template.tsx` [05 §8; 06 §4]. The frame does not move.
- Button hover uses `--dur-fast`. The skeleton pulses at 1.6 s.
- Reduced motion: the page change is a fade; the skeleton is still. No list stagger.

## 12. Accessibility

- Focus moves to the `h1` (`tabindex="-1"`) when A8 renders in place, then Tab reaches "Switch workspace". The frame's controls come before the heading in the page order.
- The `h1` is the first element of `main`. The icon is decorative (`aria-hidden`). The restricted state is also written in words; colour does not carry it.
- The address stays in the browser bar; the title says what was tried. Document title "Access denied · CellScribe".
- Role names are plain text. Long names truncate with a tooltip that keyboard focus also opens.
- Contrast AA in Midnight and Daylight; the card is solid in Daylight, with reduced transparency or the "solid surfaces" setting [P43]. The visible `--focus-ring` shows on both buttons.
- Live region: none needed, since focus moves to the heading.

## 13. Acceptance criteria, tests and open questions

| # | Criterion | Test |
| --- | --- | --- |
| 1 | A route whose capability is missing renders A8 in place and the address does not change | "A8 shows in place for a route the capabilities do not allow" |
| 2 | A 403 on a page's main data renders A8 and refreshes `/v1/me` | "A8 shows on a 403 for the page's main data" |
| 3 | The copy names the page, the scope and the roles when they are available, and falls back to the partial copy when not | "A8 names the roles it needs" · "A8 falls back when roles are missing" |
| 4 | The web never compares role text: the test passes a role string that matches no preset and the copy still shows it | "A8 shows required roles as text without comparing them" |
| 5 | `/` with no membership shows A8 for a person who is not an organisation admin, and B1 for one who is | "A8 shows at the root for a person with no membership" |
| 6 | A workspace that is not a membership, and a flag that is off, show A9 and never A8 | "A8 does not show for a non-member workspace" |
| 7 | "Switch workspace" opens B4, and is absent with no membership | "A8 switches workspace through B4" |
| 8 | Focus lands on the `h1` | "A8 moves focus to the heading" |
| 9 | A disabled action with a reason does not render A8 | "A8 is not used for a disabled action" |
| 10 | No axe violation (serious or critical) in both themes at the test widths | "A8 passes accessibility checks in both themes" |
| 11 | The no-membership page offers "Sign out", which signs the person out and opens A1 | "A8 offers sign out when there is no membership" |
| 12 | Every page but the no-membership one offers "See what each role can do", which opens J4 (P76) | "A8 links to roles and permissions" |
| 13 | 1920, 1440, 1280, 1024, 768 and 390 behave as section 10 | Playwright: "A8 at the test widths" |

Approved by the user on 19 Nov 2026 (02 §12):
- A8-2 · Request access (P46): left out of the MVP, and the page says whom to ask.

Settled by ADR 0010 (20 Nov 2026):
- **A8-1 · ADR 0010 (06 Q21):** A8 names the workspace admins through C5 only to a current member of that workspace; otherwise the copy says "your admin". No new definer function; revisit with B26.
- **A8-3 · ADR 0010 (06 Q22):** `required_roles` is in the 403 problem+json, display text in the request's locale; the guard requests the page's main data once. A resource the caller may not know exists answers 404, which shows A9, not A8.

Settled in the group review (main thread, 19 Nov 2026):
- A8-4: A8 is a kit composition in `components/feedback`, as O4, O13 and O14 are [06 §2.2].
- A8-5: the no-membership page uses the `(setup)` card layout with a "Sign out" link.
- A8-6: no new component. `EmptyState`'s approved full-page form serves A8 and A9 (section 5).

**Built in batch 3.2** (25 Nov 2026):

- Checked in 3.2. The two actions are buttons that navigate (backlog B71); nothing else differs.
