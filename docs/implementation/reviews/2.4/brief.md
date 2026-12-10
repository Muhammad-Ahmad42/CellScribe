# Batch 2.4 · the brief for the app frame builders

Batch 2.4 builds the app frame C1 on the data layer of batch 2.5 (P144). The plan's row is 10 §3, batch 2.4. Its scope:

- the frame: rail, top bar, sheet, bottom bar;
- the settings menu (P71); O1 to O4 and O14;
- page transitions;
- every route of 06b stubbed, so navigation works end to end.

It is done when C1's 29 acceptance criteria pass at 1440, 1280, 1024, 768 and 390, the shell of D1, E6, D4, E7 and F5 matches its captures, and every 06b route answers with its stub, A8 or A9.

## Read first

- `CLAUDE.md` (code rules, the data path), `docs/implementation/reviews/2.5/brief.md` (how the data layer is used) and `docs/implementation/adr/0014-batch-2-5-data-layer.md`.
- `docs/implementation/screens/C1-app-frame.md`, all of it. Then the specs your part needs:
  - `O1-workspace-switcher.md`, `O2-user-menu.md`, `O3-notifications.md`, `O4-help-and-support.md`, `O14-session-ending.md`;
  - `A8-access-denied.md`, `A9-page-not-found.md`;
  - the settings pages' layout in C1 §4.4 (P71).
- `docs/implementation/06-frontend-architecture.md` §2 to §4, §8, §11, §14; `docs/implementation/06b-route-map.md` (every route, its view capability and flag); `docs/implementation/06d-frontend-lint-rules.md`.
- The kit: `apps/web/src/components/layout/*`, `components/overlays/*`, `components/feedback/*` and `docs/implementation/05-design-system.md` §10. The Navigation and Glass boards' redraws in `apps/web/src/dev/gallery/navigation/` and `glass/` show the kit composed as the frame.
- The data layer, through each folder's `index.ts`: `lib/session` (`useMe`, `useWorkspace`, `useCan`, `useFlag`, `SessionScopeProvider`, the clock), `lib/realtime` (`EventsProvider`, `useLiveStatus`, `useLiveEvent`), `lib/store` (`StoreRegistryProvider`), `lib/counts`, `features/approvals`, `features/account`, `lib/toasts`, `lib/clock`.

## Who owns what

| Worker | Owns | Starts |
| --- | --- | --- |
| W7 · routes | `config/navigation.ts` and its tests, `lib/navigation/**`; every `page.tsx`; `app/page.tsx` (the `/` redirect); `app/(auth)` and `app/(setup)` layouts; `app/not-found.tsx`; A8 and A9 (`components/feedback/access-denied.tsx`, `page-not-found.tsx`); `components/layout/route-stub.tsx`; the `shell.nav.*` and `shell.titles.*` keys in `messages/en/shell.json` | now |
| W8 · frame | `components/layout/app-shell.tsx` and the frame's client compositions (rail, icon rail, sheet, bottom bar, top bar, settings menu, page transition, live region, paused pill); `lib/frame/**` (the counts context); the `app/(app)/**` layouts, `template.tsx` and `error.tsx` files; each feature's frame-count provider; B43's kit changes; the frame's other `shell.*` keys | after W7's `config/navigation.ts` and `lib/navigation` exist |
| W9 · overlays | O1 in `features/workspaces/`; O2 and O3 in `features/account/` (beside the counts); O4 as `components/overlays/help-menu.tsx`; O14 as `components/overlays/session-ending-dialog.tsx` around 2.5's `SessionEnding`; their message keys; the contract additions O3 needs, through W1 | after W7's navigation config |
| W10 · QA | e2e for C1's 29 criteria at five widths, the shell diff, every route answering, axe; B48's contrast over the image ground | after W8 and W9 |

Paths are under `apps/web/src/` unless they start with `packages/`, `scripts/` or `docs/`.

## Interfaces between workers

Use these names; add, but do not rename.

### W7: navigation and routes

- **`config/navigation.ts`:** one `NavEntry` per routed screen of 06b, in the shape of 06 §3.2: `id`, `path`, `scope`, `title` key, `area`, `crumbs`, `capability`, `flag`, `rail`, `bottomBar`, `settings`, `help`, `query`.
  - Capabilities and flags are typed with `config/capabilities.ts` and `config/flags.ts`.
  - A unit test checks both ways that every `page.tsx` has an entry and every entry a `page.tsx`.
- **`lib/navigation`:**
  - `hrefFor(id, params)`; `entryForPath(pathname)`; `currentArea(pathname)`;
  - `firstAllowed(area, access)` for an area's first entry the person may open (06 §3.2);
  - `railItems(access)`, `bottomBarItems(access)`, `sheetItems(access)` and `settingsGroups(access)`, which hide what a capability or a flag forbids;
  - `routeAccess(entry, access)`, returning `allowed`, `denied` (A8) or `missing` (A9).
  - `access` is `{ can(capability), flag(name) }`, built from `lib/session`'s hooks, so these stay plain, testable functions.
- **Routes:**
  - Every page is a route file that composes `RouteStub` with its entry ID. `RouteStub` shows the page header with the entry's title and crumbs, and an empty body.
  - A client guard renders A8 or A9 in `main` when `routeAccess` says so, with the address unchanged.
  - `/` replaces the URL with the last workspace's `start_route` (a cookie), else the first membership's (06 §3.3).
  - `(auth)` (A1 to A7) and `(setup)` (B1 to B4) use `AuthShell`.

### W8: the frame

- **`AppShell`** takes `slots`: `switcher` (O1's trigger and overlay), `help` (O4), `notifications` (O3), `userMenu` (O2), and `children` (the page). It reads `lib/navigation` and the session for the rail, the sheet, the bottom bar and the current area. It renders C1 §4 to §12 at the five widths.
- **Counts:** `lib/frame` gives `FrameCountsProvider` and `useFrameCount("approvals" | "unread")`. The features' `ApprovalsFrameCount` and `UnreadFrameCount` (client) fill it from 2.5's hooks. The rail reads it, since kit components never import a feature. On a page change a failed count is fetched again (C1 §8).
- **Layouts:**
  - `w/[workspaceId]/layout.tsx` composes `SessionScopeProvider` (the workspace), `StoreRegistryProvider`, `EventsProvider`, the two count providers, `AppShell` with W9's slots, and the last-workspace cookie.
  - `org/[organisationId]` and `account` show the last workspace's rail with Settings current (P53).
  - `template.tsx` plays the page transition.
  - `error.tsx` shows the page error in `main`.
- **The current pill** slides between rail items (C1 AC17) with Motion's `layoutId`. Measure the JavaScript budget (`node scripts/checks/live-build-check.mjs`, then `node scripts/checks/js-budget.mjs`; limit 300 KB, P147) and report the figure. If `domMax` would pass the limit, stop and report instead of building around it.

### W9: the overlays

- **O1 to O4** are each one element that W8's layouts place in a slot. Each holds its own trigger, named and with `aria-haspopup` as C1 §9 says, and its overlay.
- **O3's list** needs endpoints the contract does not have yet. W9 writes them through W1 (the contract keeper), then builds a service pair, fixtures, a store and hooks as 2.5 does.
- **O14** mounts at the root over any signed-in page. It reads `useSessionClock` and the session's actions, puts 2.5's `SessionEnding` in a Radix Dialog (focus trap, inert page), and leads to A6 when the session ends.

### Words

Copy lives in `messages/en/shell.json` (the frame and navigation), `states.json` and the overlays' namespaces. Server parents pass the words to client parts as props.

## Rules that matter most here

- Route files only compose (L5): they import components, providers and feature public entries, and read only their params. Links come from `hrefFor`, never typed by hand (L11).
- Features never import each other (L4). A part two features use moves to `components/` or `lib/`.
- The kit stays as built. A kit change (B43's IconButton rail tone, account form, 24 size and disabled look; the TopBar's scrolled glass; tooltips on the icon rail; one `Tooltip.Provider` at the root; the Divider's glass tone) is made where the kit lives, with its tests, and keeps every gallery board within 0.1 %. Run `node scripts/reference/capture-gallery.mjs --out=docs/implementation/reviews/2.4/gallery` after kit changes.
- The rules of `CLAUDE.md` and 06d. Install nothing, commit nothing, edit no file another worker owns. Never run `npx`, `curl`, `wget`, `pnpm add`, `pnpm dlx` or a command with `-g`.

## Checks before you report

From `apps/web`: `node node_modules/eslint/bin/eslint.js --max-warnings=0 <files>`, `pnpm run --silent typecheck`, `pnpm exec vitest run`, `pnpm exec prettier --check <files>`. From the root: `node scripts/checks/run-checks.mjs <files>`. A mock build for browser checks: `NEXT_PUBLIC_CELLSCRIBE_DATA_SOURCE=mock NEXT_TELEMETRY_DISABLED=1 node node_modules/next/dist/bin/next build`. This machine's browser tests run on the local Chrome (`channel: "chrome"`) through a config outside the repository; the project's `playwright.config.ts` stays as it is.

Report in under 400 words:
- the files you wrote;
- the test counts;
- each decision you need, with options and a recommendation;
- each place a source is unclear or contradicts another.
