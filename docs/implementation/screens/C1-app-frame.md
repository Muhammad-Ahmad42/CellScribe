# C1 · App frame

## 1. Identity

| | |
| --- | --- |
| ID and name | C1 · App frame |
| Route | None of its own. It is the three `(app)` layouts: `w/[workspaceId]/layout.tsx` with `template.tsx` beside it, `org/[organisationId]/layout.tsx` and `account/layout.tsx` [06 §3.1; 06b · C1] |
| Release | MVP (no flag) [INV · C1]. Rail areas behind V1 flags: Worklist and Network health `web_workspace`, Changes `changes`, Ask CellScribe `ask`, Knowledge base `knowledge_base`, Field visits `field`, Manager `manager_pages` [06b · Rail areas, Flags] |
| Label | confirmed [INV · C1]. Each part carries its own label below. The organisation and account variants are approved (P53) |
| Can see it | Anyone with a session; on workspace pages, members of that workspace only; on organisation pages, an organisation listed in `/v1/me` [06b · C1; 06 §3.3; F1]. Integration keys never sign in [INV · Roles] |
| Can act on it | Per action (section 7). An area needs its view capability; Settings, help, notifications, the user menu and the workspace button need none [06b · Rail areas, Overlays]. The web never compares roles [0009 · C13] |

## 2. Reference

Designed. C1 is the shell of the five designed app screens and the subject of the Navigation board [patterns · shell; board navigation].

- Boards: `reference/extracted/boards/navigation.html`, `spacing-shape-and-layout.html`, `glass.html`, and the shells in `d1-home.html`, `e6-analysis-results.html`, `d4-issue-analysis.html`, `e7-approvals.html`, `f5-reply-review.html`.
- Screenshots at 1440: `reference/screenshots/d1-home--midnight.png`, `d1-home--daylight.png`, `e7-approvals--midnight.png` and the other designed pairs; `navigation--midnight.png`, `navigation--daylight.png`; `spacing-shape-and-layout--midnight.png`.
- Measurements: `reference/extracted/measurements.json`, keys `rail`, `topbar` and `main` of each screen.
- Fidelity: the shell of D1, E6, D4, E7 and F5 matches its captures at 1440 in both themes within 0.1 % [05 §14; 02 · P13].

Where the references differ, C1 follows the five screens [05 §1]:
- **Breadcrumbs.** The inventory puts them in the top bar [INV · C1], and the Navigation board draws "/ Approvals" there. The screens draw them in the page header, and 06 follows the screens [06 §4; patterns · Page header]. C1 has none; `PageHeader` renders them.
- **Desktop rail.** The board's rail has a text-only logo row with a "Collapse the menu" button, padding 12 and a fourth group. The screens have the logo square with the wordmark, padding 16 × 12 and no collapse button (C1-4). The fourth group (Field visits, Manager) is kept: 06b orders the rail by the board.
- **Smaller stages.** The board's laptop, tablet and phone stages are sketches narrower than devices. Their 48-high top bars on laptop and tablet, the tablet's title in place of the workspace button, and the narrowed bottom-bar items are not followed where 06 §4 or the class sizes say otherwise. The Glass board's phone sketch puts the mark at the end; C1 follows the Navigation board, mark first. Section 10 names each choice.

## 3. Purpose, entry points and exits

Wrap every signed-in page with navigation to the areas the person may use, the name of the workspace, and the doors to another workspace, help, notifications and the account [INV · C1].

- Entry: every signed-in page. `/` after its redirect, sign-in's `returnTo`, a workspace switch (O1), and the links in M4 to M10, whose path names the workspace [06 §3.3, §3.4; 06b · Emails].
- Exits: a rail area, at its first entry the person may open [06 §3.2]; O1 to O4 from the top bar; A6 when the session ends [06 §5]; a full reload when O1 switches workspace [06b · O1].

## 4. Layout

### 4.1 Desktop, measured at 1440 (Midnight, on the image)

| Part | Rule [patterns · shell; 05 §6.1, §10] | Measured | Kit and utilities |
| --- | --- | --- | --- |
| Page root | A flex row that may wrap, at least the viewport high, on the ground | 1440 wide | `AppShell`: `flex flex-wrap min-h-screen` |
| Rail | `nav`, 240 wide, padding 16 × 12, items 2 apart, an end border | x 0, y 0, 240 × the page height (960 on D1, 1040 on E7) | `Rail`: `basis-rail max-w-rail py-4 px-3 gap-rail border-e` |
| Logo row | A link to the start page (inferred: four screens link it to D1); 44 high, padding 0 8, 10 from square to wordmark, 10 below | y 16 to 60; square x 20 to 50 | `h-rail-logo px-2 gap-rail-wordmark mb-rail-logo-after`; `Logo` sm (30, radius 9, bars at stroke 2.5); "CellScribe" in `text-wordmark` (600 17/24, −0.01 em), `rail-text-strong` |
| Area item | 36 high, pill-shaped, padding 0 12, icon 20 then 10 to the label, 500 14/20 in `rail-text` | first item y 70 to 106; x 12 to 228; label from x 54 | `NavItem`: `h-nav-item gap-nav-icon px-3 rounded-full text-control`; hover `bg-rail-hover text-rail-text-strong` |
| Count | At the item's end: 20 high, at least 20 wide, padding 0 6, 600 11/20 on `rail-count` | ends at x 216 | `NavCount`; in the current item `bg-nav-count-current text-on-nav-active` |
| Divider | 1 px `rail-border`, 7 above and below, 12 in from each side | x 24 to 216 | the rail's divider: `my-rail-divider mx-3` |
| Settings | Pushed to the foot by a spacer | ends 16 above the rail's foot | `mt-auto` |
| Content column | `flex: 999 1 560px`, min-width 0 | x 240, 1200 wide | `basis-shell-content min-w-0` |
| Top bar | `header`, at least 64 high, padding 12 × 28, gap 12, a bottom hairline; no wrap (inferred: the name truncates instead) | x 240, y 0, 1200 × 65 (64 and the 1 px line) | `TopBar`: `min-h-topbar-app py-3 px-page-inline gap-3 border-b` |
| Workspace button | At the start: 36 high, padding 0 10 0 4, gap 8, pill-shaped; the 28 mark, the name in 500 14/20, `chevrons-up-down` 16 in `text-muted` | x 268, y 14 | `WorkspaceButton` |
| End group | Help 40, notifications 40 with the dot, account 44 × 40 holding the 32 avatar | help x 1264 to 1304; bell x 1316 to 1356, dot x 1340 to 1348, y 20 to 28; account x 1368 to 1412, avatar x 1374 to 1406, y 16 to 48; buttons y 12 to 52 | `IconButton`; with `dot`; `account` width with `Avatar` |
| Main | `main`, at most 1180, centred; padding 24 × 28 × 40, or 20 at the top under breadcrumbs; regions 20 apart | x 250, y 65, 1180 wide, inner 1124 | `max-w-page mx-auto pt-6 px-page-inline pb-page-bottom gap-page-region`; `pt-page-top-crumbs` |

Rail contents [board navigation; 06b · Rail areas]: Home, Worklist, Network health · Analyses, Approvals, Email agent, Reports, Changes · Ask CellScribe, Knowledge base · Field visits, Manager · Settings at the foot. The MVP shows Home · Analyses, Approvals, Email agent, Reports · Settings. A divider stands only between two groups that both show an item (inferred). Icons, to confirm in the step 2.2 mapping [05 §9]: `house`, `list`, `layout-grid`, `activity`, `square-check-big`, `mail`, `file-text`, `arrow-left-right`, `message-square`, `book-open`, `map-pin`, `users`, `sliders-horizontal`; in the top bar `chevrons-up-down`, `circle-help`, `bell`; at smaller widths `menu`, `x`, `ellipsis`.

Rail rules:
- An item the person may not open is hidden, and so is one whose flag is off, in the rail, the sheet, the bottom bar and the settings menu [06 §8; F3; F4]. Capabilities and flags are the current workspace's in `/v1/me` [06 §5].
- An area opens its first entry the person may open, through `hrefFor` [06 §3.2]: Email agent opens F1 for most and F8 for someone who may open only complaints; Settings opens the first settings page allowed in the order workspace, account, organisation, so a care agent lands on J1 (AC5); the settings menu keeps 4.4's order (approved, P154).
- The current item is the area of the page's navigation entry [06 §3.2]: D4 and E6 mark Analyses, F5 marks Email agent [boards D4, E6, F5]. A8, A9 and pages with no entry mark none.
- Approvals shows the number of approvals waiting for the person: E7's "Waiting for you · 3" and the rail's "3" agree (inferred from the boards) [06b · Rail areas].

### 4.2 Scrolling, ground and glass

- **Scrolling.** The top bar stays at the top of the content column while the page scrolls under it, and turns to glass only then [board glass]. The rail stays in view too, as tall as the viewport, scrolling on its own when its items overflow (approved, P55). Visual captures set the viewport to the page height, as `scripts/reference/capture-screenshots.mjs` does, so the rail fills the page as in the reference.
- **Layers.** The sticky bars sit above the page and below overlays, which use the stacking value `--z-sticky` (05b), below `--z-dialog` (approved, P55).

| Part | Midnight on the image (the default) [05 §7; 05b §5] | Daylight; or Midnight with reduced transparency or "solid surfaces" [02 · P43] |
| --- | --- | --- |
| Ground | `bg-night` with the background image; `data-ground="image"` on the page root [02 · DS1] | `bg`, no image |
| Rail | `glass-panel` (70 %) with `panel-backdrop` (blur 24, saturation 140 %), end border `glass-line`, no shadow | `rail-bg`, end border `rail-border` |
| Top bar | Transparent with a `glass-line` hairline; once content is under it, the `glass` recipe (86 %, blur 16) with the inset edge only, no shadow, radius 0 [board glass] | `bg` with a `border` hairline; glass under content in Daylight; always solid with reduced transparency or solid surfaces |
| Workspace button | The control fill and edge | `surface-1`, `border-strong` |
| Notification dot | `critical`, ringed in Night | ringed in `surface-1` |
| Current item | `nav-active` (mint at 16 %) with `on-nav-active` | Daylight: the Graphite pill with mint text |

- Panels stay 70 % as drawn; the sheet and the menus use `glass` at 86 %; the scrim is plain [02 · P41].
- At most two blurred layers stack [MP 6.12]: the panels and one floating layer. Once the top bar is glass it is the floating layer, so while a top-bar menu, the sheet or a dialog is open it keeps its fill without the blur (approved, P56).

### 4.3 What the frame holds

- **Slots**, filled by the layout route [06 §4]: the switcher (O1, feature `workspaces`), notifications and the user menu (O3, O2, feature `account`), the approvals count (feature `approvals`). Help (O4) is a kit composition [06 §2.2].
- **Page change.** `template.tsx` wraps only the page inside `main`; the rail, top bar, bottom bar, sheet and O11's host sit outside it, so they never move or remount [06 §4].
- **O11** has its host in the workspace layout, outside `template.tsx`, so it stays open across pages. **O14** is mounted at the root, over any signed-in page [INV · O11, O14; 06 §4].
- **Errors.** An `error.tsx` under each of the three layouts shows the error state in `main` while navigation keeps working; a failure in the frame itself falls to `global-error.tsx`, a plain page with a reload [06 §14]. A8 and A9 render in `main` when there is a session [06 §3.3].
- **Demo data badge.** The root layout draws it whenever a mock service runs, and nothing hides it [06 §7; F5]. It is not part of C1: it stacks above every frame layer and overlay, takes no space in the frame, and covers no frame control at any of the test widths; its corner is set with the root layout. Captures mask its box (06 Q17). The development toolbar is not part of C1 [06 §13].

### 4.4 The settings menu (approved with the H to J specs, P71)

- Shown on every page whose navigation entry has `settings` [06 §3.2]. Three groups, in this order: "Workspace" (J6 to J16, J20, J21), "Organisation" (B2's details by P50, I1, I2, J3 to J5, J17 to J19), "Your account" (J1, J2) [06b · Rail areas]. Entries hide as rail items do; the organisation group reads the capabilities and flags of the current workspace's organisation, or of the organisation in the path [06 §8; 0009 · C12].
- Form (approved, P71): from 1024, a 240-wide column at the start of the page body, `nav aria-label="Settings"`, built from the rail's parts: group labels (`cs-nav-group`: 500 12/16 in `rail-text`) and `NavItem` rows without icons. Below 1024, the same list sits under a full-width secondary `Button` naming the current page, which opens it in place (`aria-expanded`).
- Page layout (approved, P71): every settings page puts the menu first, then a content column that holds the page header, the banner slot and the body, so the menu comes first in the keyboard order at every width. From 1024 the two sit side by side, 20 apart (`gap-page-region`); the content column takes the rest of main, 864 at 1440, with no narrower cap for form pages. Below 1024 they stack: the menu's Button, then the content column.

### 4.5 Organisation and account pages (approved, P53)

As approved (P53):
- The rail, sheet and bottom bar of the last workspace (the cookie, else the first membership) [06 §3.3], with Settings current, and the settings menu of 4.4.
- The workspace button names that workspace and opens O1. The counts are that workspace's, loaded once, since the event stream belongs to the workspace layout [06 §6.5].
- With no membership (an organisation admin on I1 or I2 [0009 · C4]): the rail holds Settings only, and the workspace button names the organisation, with its first letter as the mark, and opens O1's empty form (approved, P95).
- A workspace path that is not a membership shows A9 in this same form [06 §3.3].

## 5. Components

Kit [components; 05 §10]: `AppShell`, `Rail` with `NavItem`, `NavCount`, group labels and dividers, `TopBar`, `WorkspaceButton`, `BottomBar`, the menu sheet (`Sheet`), `Scrim`, `IconButton` (dot, account width), `Avatar`, `Logo` sm, `Tooltip`, `Pill` (warning), `Card`, `Button`, `ErrorState`, `LoadingState`, `Skeleton`, `VisuallyHidden`. Home: `components/layout` [06 §4]. The O1 to O4 triggers are frame parts; their menus belong to the overlays [06 §2.2]. Copy namespace `shell` [06 §12].

Variants the Navigation board draws (kit variants, 02 · DS6): `IconButton` `rail` (rail colours, from `.cs-rail .cs-iconbtn`) and its current form, `rounded-full bg-nav-active text-on-nav-active`.

Approved (P57):
- **SkipLink** (`components/layout`). Purpose: the first tab stop, a link to `main`. Hidden until focused, then shown at the top start corner above the frame (`top-3 start-3`) in the secondary small Button's look. No variants. Extends the Buttons board.
- **SettingsMenu** (`components/layout`), approved with the H to J specs (P71). Purpose: the grouped navigation between settings pages (4.4). Variants: `column` (from 1024) and `disclosure` (below). Extends the Navigation board's rail parts (`cs-nav-group`, `cs-nav-item`).

## 6. Data

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Person's name | string | — | Avatar initials: the first letters of the first two words, upper case ("MA"); the full name is O2's | `GET /v1/me` `user.display_name`, through the session store; Phase 3 `lib/session/session-service.mock.ts` [06 §5] | `meFixtures.twoWorkspaces` in `lib/session/mocks/me.fixtures.ts` (inferred location, as A8 and B4) |
| Workspace name | string | — | The button's label, truncated with a tooltip [MP 7]; the mark is its first letter, upper case ("N") | `workspaces[].name` of `[workspaceId]` | `meFixtures.twoWorkspaces` |
| Capabilities | array of `Capability` | — | Show or hide each item (4.1) | `workspaces[].capabilities`; `organisations[].capabilities` for the organisation group | `meFixtures.twoWorkspaces`, `meFixtures.engineerNoApprovals`, `meFixtures.careAgent`, `meFixtures.orgAdmin` |
| Flags | map of `FlagName` to boolean | — | Off hides the item everywhere | `workspaces[].flags`; `organisations[].flags` [0009 · C12] | `meFixtures.mvpRelease`, `meFixtures.managerV1` |
| Start route | string, a path | — | The logo's target | `workspaces[].start_route` [0009 · C13] | `meFixtures.twoWorkspaces` |
| Organisations | array of `{ id, name, is_admin, capabilities, flags }` | — | The settings menu's organisation group; organisation pages | `organisations[]` | `meFixtures.orgAdmin`, `meFixtures.orgAdminNoMembership` |
| Last workspace | string, an ID | — | The workspace shown on organisation and account pages (4.5) | The cookie the workspace layout writes [06 §3.3] | set in the test |
| Approvals waiting for you | integer, 0 or more | approvals | Hidden at 0; 1 to 99 as digits, "99+" above (approved, P55); proportional digits, as `.cs-nav-count` draws them (the export governs the look, 05 §1; settled in the 2.5 design review) | `GET /v1/workspaces/{ws}/approvals/count`, answering `{ count }` for what `GET /approvals` lists for the person [07 §11] (**inferred**: no source has a count) | `approvalsFixtures.waitingCount` (3, the export's), `.waitingCountNone` (0), `.waitingCountMany` (120) in `features/approvals/mocks/approvals.fixtures.ts` |
| Unread notifications | integer, 0 or more | notifications | A dot above 0; the number goes into the bell's name only | `GET /v1/workspaces/{ws}/notifications/unread-count`, answering `{ count }` over `delivery.notification` [07b · 1] (**inferred**: no source has a notifications endpoint [04 §9.3]) | `notificationsFixtures.unreadCount` (2, the export's), `.unreadNone` (0) in `features/account/mocks/notifications.fixtures.ts` |
| Live events | `{ type, resource_type, resource_id, version }`; `approval.requested`, `approval.decided` and `cause.labelled` carry version null, and `cause.labelled` names resource `cause` with the issue's ID (batch 5.5); `agent_run.updated` (resource `agent_run`, the run's ID, version null) and `reply.sent` (resource `reply`) join the email agent's screens (batch 5.7) | — | Not shown. `approval.requested` and `approval.decided` refresh the count; `membership.changed` refreshes `/v1/me`; `reset` refreshes both [06 §6.5] | `GET /v1/workspaces/{ws}/events`, forwarded at `/api/v1/workspaces/<id>/events` [07 §8; B7]. For the bell, `notification.created` and `notification.read` on the person's own channel (**inferred** in 07 §8) | `eventsFixtures.approvalRequested`, `.membershipChanged`, `.streamDropped` in `lib/realtime/mocks/events.fixtures.ts` (inferred location) |
| Session | `status`; `expiresAt`, a UTC instant | — | Chooses the loading form, the error form or the frame; O14 before `expiresAt` | The session store at the root [06 §5; 06 Q7] | `sessionFixtures.ready`, `sessionFixtures.loading` in `lib/session/mocks/session.fixtures.ts` |
| Error | `AppError`: `kind`, `traceId`, `retryAfter` | seconds, for `retryAfter` | The error copy (section 8) | problem+json [06 §6.2] | `problemFixtures.timeout`, `problemFixtures.unavailable`, `problemFixtures.rateLimited` in `lib/mock/problem.fixtures.ts` |
| Areas, titles, help | `NavEntry` | — | Labels from `messages/en/shell` | `config/navigation.ts` [06 §3.2] | none: configuration |

Fixture values are the export's: the person with initials "MA", North region as Manager and South region as Viewer [board navigation], 3 approvals [board E7], 2 unread [the five screens]. The frame shows no time, so no time zone. Counts load once per workspace frame and live in the store registry, so moving between pages refetches nothing [06 §6.3]. No count is fetched when its item is hidden.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Open an area | Click, or Enter, on a rail item, an icon, a sheet row or a bottom-bar item | Client navigation to the area's first entry the person may open; the sheet closes | The area's view capability [06b · Rail areas]; Settings: anyone signed in | none. A page with unsaved input raises its own guard [06 §10] | The page changes; the item turns current and the pill slides | A8, A9 or the page's error state, inside the frame (section 8) |
| Go to the start page | Click on the logo | Opens the workspace's `start_route` | anyone with the workspace | none | The page changes | as above |
| Open a settings page | Click, or Enter, on a settings menu entry | Navigation to that page | The entry's capability [06b · I, J] | none | The page changes; the entry turns current | as above |
| Switch workspace | The workspace button; on phones, the mark | Opens O1; choosing reloads (O1's spec) | any member [06b · O1] | none | O1 opens | O1's spec |
| Open help | The help button | Opens O4 | none; O4's link to J21 needs `service_health.read` | none | O4 opens | O4's spec |
| Open notifications | The bell | Opens O3 | none: the API filters the list | none | O3 opens | O3's spec |
| Open the user menu | The account button | Opens O2 | none | none | O2 opens | O2's spec |
| Open the menu | The menu button (tablet) or More (phone) | Opens the sheet; focus moves into it | anyone | none | The sheet slides in | — |
| Close the menu | The close button, Escape, a click on the scrim, or a choice | Closes the sheet; focus returns to its trigger | anyone | none | The sheet closes | — |
| Skip to main content | Enter on the skip link | Focus moves to `main` | anyone | none | Reading starts at the page | — |
| Retry | "Retry" in the frame's error state | Loads `/v1/me` again | anyone signed in | none | The frame appears | The error stays, with its reference |
| Sign out | "Sign out" in the frame's error state | The session sign-out handler, then A1 [06 §3.1] (inferred: without `/v1/me` the user menu cannot show) | anyone signed in | none | A1 shows | A critical banner "Couldn't sign you out. Try again." (as B4) |

## 8. States

| State | When | Exact copy | Scenario |
| --- | --- | --- | --- |
| Default | `/v1/me` and the counts are loaded | The labels of section 4; the count "3"; the bell named "Notifications, 2 unread" | default |
| Loading | `/v1/me` is loading | No copy. The rail shows the logo row, five `Skeleton` rows in the items' shape (36 high, pill-shaped) and one at the foot; the top bar shows a `Skeleton` in the workspace button's shape and three in the buttons'; `aria-busy="true"` on both. A count still loading shows nothing and arrives without moving anything | slow |
| Error | `/v1/me` fails: a time-out, the network, a 5xx | The rail shows the logo row only; the top bar is empty. `main` holds the in-card `ErrorState`: title "Couldn't load your workspaces"; the shared cause line and "Nothing was lost." (06 §9), such as "The request timed out. Nothing was lost."; "Reference {traceId}" when there is one; a small secondary "Retry" and a tertiary "Sign out" | error |
| Error, rate limited | `/v1/me` answers 429 | As Error, with the line "Too many requests. Try again in {seconds} seconds." (06 §9). "Retry" waits until then [06 §6.2] | error, with `problemFixtures.rateLimited` |
| Error, one count | One count fails while the frame loads; the rest of the frame keeps working | Approvals: the count shows "–"; hover or focus shows the tooltip "Couldn't load the count"; the item is named "Approvals, count not loaded". Bell: no dot, named "Notifications, unread count not loaded". Both retry on the next live event or page change (inferred) | partial, or error for one feature |
| Empty | Nothing waits and nothing is unread | No count and no dot; the bell is named "Notifications" | empty |
| No permission | A capability is missing, or a flag is off | The item is hidden everywhere (4.1). A route not allowed shows A8 in `main`, with no item current | no permission |
| Stale (approved, P54) | The event stream has been down for 30 s | A warning `Pill` with the clock icon, "Live updates paused", in the top bar before Help; on phones it takes the area label's place. Announced once: "Live updates paused. Counts may be out of date until CellScribe reconnects." When the stream is back, the pill goes and "Live updates are back." is announced | `eventsFixtures.streamDropped`; no toolbar control |
| Page error | A page fails to render | The page's place in `main` holds the in-card `ErrorState`: "Couldn't show this page" · "Something went wrong while showing it. Nothing was lost." · "Reference {traceId}" · "Retry". The frame keeps working [06 §14] | a test page that throws |
| Session ended | A 401, or the session expires | A6 replaces the page, with `returnTo` [06 §5] | the toolbar's "end the session" [06 §13] |
| Not applicable | Partial data, Not enough data, Waiting for approval, Offline, Validation, Success | The frame holds no figures, approvals, forms or results; the page change is the feedback for navigation. Offline belongs to the field app; a lost connection here is an error [06 §9] | — |

## 9. Overlays and emails

C1 owns the triggers; the overlays' content is specified in the overlays group.

| Overlay | Trigger and accessible name | Anchor | Count or badge | Keyboard |
| --- | --- | --- | --- | --- |
| O1 Workspace switcher | The workspace button, "{workspace}, switch workspace"; on phones the mark alone, same name | Below the trigger, start-aligned; on phones a sheet from the foot [board glass] | none | Tab to it; Enter, Space or Down arrow opens; Escape closes and returns focus |
| O4 Help and support | The help button, "Help" | Below, end-aligned | none | as O1 |
| O3 Notifications | The bell, "Notifications, {n} unread", or "Notifications" | Below, end-aligned, 360 wide (`w-menu-wide`) [board navigation] | The dot while unread is above 0 | as O1 |
| O2 User menu | The account button, "Your account" | Below, end-aligned | none (the initials) | as O1 |
| O11 Upload progress | Opened by E3; its host sits in the workspace frame and stays open across pages | its spec | its spec | its spec |
| O14 Session ending | Opened by the session store shortly before `expiresAt` [06 §5] | Mounted at the root, over any signed-in page | none | its spec |

- Each trigger has `aria-haspopup` matching its overlay's form (`menu`, or `dialog` where the overlay is a sheet or a popover that holds prose, as O4 does) and `aria-expanded` while open (1C, overlay specs).
- Emails: C1 sends none. Every email link into the app (M4 to M10) opens its page inside the frame of the workspace its path names; signed out, sign-in comes first and returns; not a member, A9; a missing capability, A8 [06 §3.4; 06b · Emails]. M1 to M3 open pages without the frame.

## 10. Responsive behaviour

| Width | Behaviour |
| --- | --- |
| Wide, 1600 and up | From 1600 main is at most 1520 (`wide:max-w-page-wide`), padded 28, so it fills the column up to 1760 and is centred beyond. The top bar, its hairline and its glass still span the column; its row starts and ends at main's inner edges, so the workspace button stands over the page title (approved, P156). At 1920: main 1520 at x 320, the title and the workspace button at x 348. Section 4.1's rail and measures are unchanged |
| Desktop, 1280 and up | Section 4.1. Top bar and main padded 28 inline [02 · DS4] |
| Laptop, 1024 to 1279 | Icon rail, 64 wide (`w-rail-icon`): padding 12 at the top and foot, none inline; items centred, 6 apart; the `Logo` sm square with 8 below (the board's lettered tile is a gallery placeholder); each area a 40 `IconButton` in the `rail` variant, the current one round in `nav-active`; Settings at the foot; no dividers. Each icon is named in a `Tooltip` at its inline end and to screen readers; Approvals' tooltip reads "Approvals · 3", and the icon shows no count [board navigation]. Top bar as on desktop, padded 24; main padded 24 [06 §4; 02 · DS4] |
| Tablet, 768 to 1023 | No rail. The top bar stays 64 high [02 · S13], padded 24: the menu button (`IconButton`, `menu`) first, then the workspace button, the end group unchanged [06 §4]. The sheet comes from the inline start over the plain scrim: `glass`, 240 wide (`w-rail`), full height, radius 16 on its end corners, an end border in `glass-line`, padding 12, rows 2 apart; a head row 40 high with "CellScribe" (600, 16) and the small close button (`x`); `NavItem` rows 44 high (`h-control-touch`) without icons, the count on Approvals, Settings last; it closes on choice [board navigation; 05 §6.2] |
| Phone, under 768 | Top bar 48 high (`h-topbar-phone`, the boards' phone sketches [board navigation]), padded 16, with the top bar's hairline: the workspace mark as a button for O1, the current area's label (600 14/20, truncated; none on A8 and A9), then the end group. Bottom bar fixed at the foot: 64 high, padding 4 × 8 plus the device's bottom safe area (inferred), `surface-1`, a top border; Home, Approvals and Reports, those the person may open, in that order, then More [06b · Rail areas]; items at least 56 wide, the 48 × 28 icon pill, 500 11/14 in `text-muted`; current `primary-text` on a `primary-soft-strong` pill; when the current area lives in the sheet, More takes that pill (approved, P153); no count (C1-3). More opens the sheet from the foot: `glass`, top radius 22 (`rounded-t-sheet`), a top border, padding 8 × 12 × 16, the decorative handle (36 × 4, `border-control`, 8 below), the tablet's head row, then 48-high rows (`h-sheet-item`): the areas not in the bottom bar, then Settings [board glass; 05 §10]. The page root keeps the bar's height clear (`pb-bottombar`); main padded 16 [02 · DS4] |

- Every frame control keeps its drawn size and grows its hit area to 44 on coarse pointers [02 · DS5].
- The layouts switch in CSS at `tablet:`, `laptop:`, `desktop:` and `wide:` (768, 1024, 1280, 1600). Parts not in use are `display: none`, so they leave the tab order and the accessibility tree, and nothing shifts after hydration [05 §6.2; MP 6.12].
- Main keeps its block padding (24 or 20 at the top, 40 at the foot) at every width; DS4 sets the inline padding (inferred).
- Test widths: 1920, 1440, 1280, 1024, 768 and 390 [MP 12].

## 11. Motion

Only the presets and durations of 05 §8 (P42); no list stagger.

| What | When | Motion | Reduced motion |
| --- | --- | --- | --- |
| Page content | Every page change under the workspace layout | `template.tsx`: a fade with the 8 px rise (`--page-rise`) at `--dur-panel`, `ease-enter`. The rail, top bar and bottom bar never move [MP 8.1; 06 §4]. The organisation and account layouts take the same template (inferred, with P53) | The fade alone |
| Current pill | The current area changes | Slides from the old item to the new at `--dur-panel` (P42), in the rail and the icon rail [MP 8.1] | Instant |
| Hover and press | Pointer on items and buttons | Colour at `--dur-fast` | The same |
| Tooltip | Hover or focus on an icon | Fade at `--dur-menu` | Instant |
| Sheet | Open and close | Slides in from its edge (inline start on tablets, the foot on phones) at `--dur-panel`, `ease-enter`, and out with `ease-exit`; the scrim fades with it (approved, P55: 05 §8 gives sheets a duration, not a movement) | A fade |
| Top bar to glass | Content reaches it | Colour at `--dur-fast` | Instant |
| Skeleton | Loading | The export's pulse, 1.6 s | Still |

Counts and the paused pill change without motion. Nothing in the frame loops except the skeleton; behind it, the ground's dots pulse in Midnight on the image (approved, P157; 05 §7).

## 12. Accessibility

- **Landmarks.** `nav aria-label="Main"`: the rail, the icon rail, the bottom bar or the sheet's list, one exposed at a time. `header` (banner) for the top bar. `main id="main" tabindex="-1"`. Settings pages add `nav aria-label="Settings"`; `PageHeader` adds `nav aria-label="Breadcrumb"`.
- **Skip link.** "Skip to main content", the first tab stop on every signed-in page; it moves focus to `main`.
- **Current item.** `aria-current="page"` on the current area in every form, and on the current settings entry, as the screens draw it; none on A8 and A9. More is a button, so it takes the current pill without `aria-current`; the sheet's link for the area carries it (approved, P153).
- **Names** (namespace `shell`):

| Control | Visible | Accessible name |
| --- | --- | --- |
| Logo | The square and "CellScribe" | "CellScribe home"; the same in the icon rail |
| Area item | Its label | Its label; Approvals "Approvals, {n} waiting for you" (the count is `aria-hidden`, the words `VisuallyHidden`) |
| Icon rail item | The icon; tooltip "Approvals · 3" | As the area item |
| Workspace button | The mark and the name | "{workspace}, switch workspace" (mark and chevrons hidden) |
| Help · bell · account | Icons, the avatar | "Help" · "Notifications, {n} unread", or "Notifications" · "Your account" |
| Menu · close · More | Icons; "More" | "Open the menu" · "Close the menu" · "More" |
| Sheet | — | `role="dialog"`, `aria-modal="true"`, named "Menu" |

- **Focus order** follows the visual order. Desktop and laptop: skip link, the rail (logo, areas, Settings), the top bar (workspace, help, notifications, account), `main`. Tablet: skip link, the top bar (menu first), `main`. Phone: skip link, the top bar, `main`, the bottom bar.
- **Keyboard.** Enter follows a link; Enter or Space opens a button; Down arrow also opens a top-bar menu; Escape closes a menu, a tooltip or the sheet and returns focus to its trigger. The sheet traps focus and starts on its close button; after a choice it closes, focus returns to its trigger, and the router announces the new page's title.
- **Live region.** One polite `role="status"` in the frame. After the first load, a changed approvals count is announced as "{count, plural, =0 {No approvals waiting for you} one {1 approval waiting for you} other {# approvals waiting for you}}", and a changed unread count as "{count, plural, =0 {No unread notifications} one {1 unread notification} other {# unread notifications}}". Nothing is announced on the first load.
- **Visible focus.** `focus-visible:focus-ring` on every frame control (2 px `focus-ring`, offset 2) [05 §13]; `main` takes focus without a ring, as it is not a control.
- **Contrast.** AA in both themes, including `rail-text` on the glass rail at the image's brightest spot, the count on `rail-count`, `on-nav-active` on `nav-active`, and the dot's ring [05 §13]. The paused state is an icon and words.
- **Reflow and preferences.** At 320 wide the phone layout holds with no sideways scroll. A cut workspace, person or area name shows in a tooltip on hover and, where its control takes focus, on keyboard focus, and only while it is cut (B58). Reduced motion as section 11; reduced transparency and "solid surfaces" as 4.2 [MP 6.11].

## 13. Acceptance criteria, tests and open questions

| # | Criterion | Test |
| --- | --- | --- |
| 1 | At 1440 the shell of D1, E6, D4, E7 and F5 matches its capture in Midnight and Daylight within 0.1 %, at release V1 as C1-5 sets it, with the viewport at the page height | The shell diff, `node scripts/reference/capture-shell.mjs` (ten captures; ADR 0015 §15) |
| 2 | On D1 the rail is 240 wide at x 0, the top bar 1200 × 65 at x 240, and main 1180 wide at x 250 | "C1 places the rail, top bar and main as measured" |
| 3 | An item whose view capability is missing is hidden in the rail, sheet, bottom bar and settings menu | "C1 hides rail items the role may not open" |
| 4 | At release MVP the rail holds Home, Analyses, Approvals, Email agent, Reports and Settings, with one divider | "C1 hides rail items whose flag is off" |
| 5 | A care agent's Email agent opens F8, and Settings opens J1 | "C1 opens an area at its first entry the person may open" |
| 6 | `aria-current="page"` marks Analyses on D4 and E6, Email agent on F5, and nothing on A8 and A9 | "C1 marks the current area" |
| 7 | Approvals shows 3; nothing at 0; "99+" at 120 | "C1 shows the approvals count" |
| 8 | An `approval.requested` event updates the count without a reload and announces it once, politely | "C1 refreshes and announces the approvals count on live events" |
| 9 | A failed count shows "–" with its reason, never 0; the bell drops its dot and says so in its name | "C1 shows a dash when a count fails" |
| 10 | The bell is named "Notifications, 2 unread" with the dot, and "Notifications" with none unread | "C1 names the bell with the unread count" |
| 11 | 1280: full rail; 1024: icon rail with tooltips on hover and focus; 768: menu button and sheet; 390: compact top bar and bottom bar | "C1 switches layout at 1280, 1024 and 768" |
| 12 | The sheet opens from the menu button or More, traps focus, closes on Escape, the scrim, the close button and a choice, and returns focus to its trigger | "C1 menu sheet traps focus and returns it on close" |
| 13 | Below 768 the bottom bar shows Home, Approvals, Reports and More, and More holds the other areas and Settings; on a page whose area is in the sheet, More takes the current pill (P153) | "C1 bottom bar keeps the rest in More" and "C1 bottom bar gives More the current pill for a page in its sheet" |
| 14 | The skip link is the first tab stop and moves focus to `main` | "C1 skip link moves focus to the main content" |
| 15 | One banner, one Main navigation and one main landmark at every width | "C1 exposes banner, navigation and main landmarks" |
| 16 | A page change fades and raises the content only; the frame's boxes do not move; with reduced motion only the fade plays | "C1 animates the page change without moving the frame" |
| 17 | The current pill slides between items, and jumps with reduced motion | "C1 slides the current pill between rail items" |
| 18 | A page that throws shows "Couldn't show this page" in `main`, and the rail still navigates | "C1 keeps navigation working when a page fails" |
| 19 | A8 and A9 render in `main` inside the frame, with the address unchanged | "C1 renders access denied and not found inside the frame" |
| 20 | While `/v1/me` loads the frame is a skeleton with `aria-busy`; when it fails, the error card offers Retry and Sign out | "C1 shows its loading and error states" |
| 21 | Midnight sits on the image with a glass rail; Daylight is solid; reduced transparency and "solid surfaces" remove every blur | "C1 turns surfaces solid for reduced transparency and solid surfaces" |
| 22 | The top bar turns glass once content scrolls under it, and no point stacks more than two blurred layers with a top-bar menu or the sheet open | "C1 never stacks more than two blurred layers" |
| 23 | A `membership.changed` event refreshes `/v1/me`, and the rail follows | "C1 updates the rail when a membership changes" |
| 24 | On organisation and account pages the last workspace's rail shows with Settings current and the settings menu (P53) | "C1 shows Settings as current on organisation and account pages" |
| 25 | The settings menu shows its three groups with only the entries allowed | "C1 settings menu lists only the pages the person may open" |
| 26 | Frame controls have 44 hit areas on a coarse pointer | "C1 grows touch targets to 44 on coarse pointers" |
| 27 | No serious or critical axe violation in both themes at the test widths, with the sheet open and closed | "C1 passes accessibility checks in both themes at the test widths" |
| 28 | The Demo data badge stays visible over the frame and covers no frame control | "C1 leaves the Demo data badge clear of frame controls" |
| 29 | After the stream is down 30 s the paused pill shows and is announced, and goes when the stream returns | "C1 shows live updates paused after the stream drops" |
| 30 | From 1600 main is at most 1520 and centred, the top bar's row meets main's inner edges, and nothing changes below 1600 (P156) | "C1 grows main from 1600 and centres it"; "C1 lines the top bar's row up with main from 1600"; "C1 keeps the drawn top bar below 1600" |
| 31 | A cut name shows whole in a tooltip on hover and on focus, inside the viewport; a name that fits shows none; no first press is lost while a tooltip loads (B58) | "C1 names a cut workspace in a tooltip on hover and on focus"; "C1 shows no tooltip for a workspace name that fits"; "C1 names a cut area on the phone in a tooltip"; "C1 keeps the first press on a trigger whose tooltip is still loading" |
| 32 | Inside the frame the ground's dots pulse by opacity alone, in turns, off under reduced motion and off the image ground, each on its dot; no pulse outside the frame (P157) | "P157 the ground's dots pulse in steps, by opacity alone"; "P157 the pulse stops under reduced motion and leaves the ground plain"; "P157 there is no pulse off the image ground"; "P157 there is no pulse outside the app frame"; "P157 each glow sits on its dot as the image is fitted" |

Approved by the user on 19 Nov 2026 (02 §12):
- C1-1 · Organisation and account pages (P53): the last workspace's rail with Settings current.
- C1-6 · Live updates stopped (P54): the "Live updates paused" pill after 30 seconds.
- C1-7 · Values no source gives (P55): accepted.
- C1-8 · Top bar glass under the two-blur limit (P56): the top bar keeps its fill without the blur while an overlay is open.
- C1-9 · `SkipLink` (P57): approved.

Settled in the group review (main thread, 19 Nov 2026):
- C1-2: settled. The settings menu's form and the settings page layout were approved with the H to J specs on 20 Nov 2026 (P71).
- C1-3: the approvals count shows on the icon rail and the bottom bar as the Navigation board draws it, in the tooltip and the accessible name only [05 §1].
- C1-4: no "Collapse the menu" button. The five screens draw none, and where the reference disagrees with itself the screens win [05 §1].
- C1-5: the test plan (step 1D) captures the designed screens at release V1 with `field` and `manager_pages` off, so their rail matches the reference.
- From C1-7, these follow approved rules, so no decision is needed:
  - the phone top bar is 48, as the boards' phone sketches draw it (06 §4 says "compact");
  - counts hide at 0;
  - the board values the frame uses get 05b names under P7.

For the contract at step 2.5, not for the user: the two count endpoints and the `notification.created` event are inferred (section 6).
