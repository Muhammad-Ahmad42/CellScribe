# Batch 3.6 · the brief: workspaces, account and administration

Started on 27 Nov 2026, on the user's "go", in the same session as 3.5. The plan's row is 10 §4. It builds the MVP settings pages: I1, I2, J1 to J4, J6 to J8, J10 to J14, J20 and J21. O13 is the kit's `ConfirmDialog` (`components/overlays/confirm-dialog.tsx`), already built; this batch adds its new openers.

## Way of working (the user, 27 Nov 2026)

Move fast and test lightly:
- One Sonnet builder per screen, several running in parallel.
- Each builder tests at 1440 and 390 with unit tests and one flow spec for its screen.
- The lead runs one final round.
- Fixes are rechecked where they are made.
- The one review is a short security look at roles and support grants (J3, J4, J21), as 10 §4 asks.

## Where each screen lives

| Feature | Screens | Route folder |
| --- | --- | --- |
| `workspaces` | I1, I2 | `app/(app)/org/[organisationId]/workspaces/` |
| `account` | J1, J2 | `app/(app)/account/profile/`, `account/notification-preferences/` |
| `admin` | J3, J4, J6, J7, J8, J13, J14, J20, J21 | `org/[organisationId]/users`, `org/[organisationId]/roles`; `w/[workspaceId]/settings/<page>/` |
| `email-agent` | J10 | `w/[workspaceId]/settings/email-agent/` |
| `reports` | J11, J12 | `w/[workspaceId]/settings/recipient-lists/`, `settings/schedules/` |

Each route file today renders `RouteStub`; replace it with the screen, behind `RouteGate`, as G1's route does (`app/(app)/w/[workspaceId]/reports/page.tsx`).

## Read first

- `CLAUDE.md` and `apps/web/CLAUDE.md`; your spec in full; 02b §3, "Settled in the group review".
- The settings layout is built: `components/layout/settings-layout.tsx` and `settings-menu.tsx` (P71). Your page is the content column only: `PageHeader`, the banner slot, then the body, 20 apart.
- Models:
  - G1 (`features/reports`) for a list with filters in the address and cursor paging;
  - O10 (`features/reports/components/new-report-*`) for a form in a Drawer, with React Hook Form, a draft and the unsaved-changes guard;
  - O12 (`features/admin`) for a dialog with a form;
  - F7's allow-sender (`features/email-agent/components/held-allow-dialog.tsx`) for an O13 opener.

## Rules

- B69: dialogs and drawers load through `useOpenedPart`. B70: `FailedInPlace` for 403 and 404. B73: glyphs from `@/components/ui/icons`.
- `pathSegment` (`lib/http`) for every path segment; `displayName` (`lib/format`) for names from outside.
- Filters in the address (nuqs). Form input in React Hook Form. Only mock data.
- Every write the spec confirms goes through O13 (`ConfirmDialog`); a typed confirmation where the spec asks for one.
- Permissions are shown as the API reports them: a withheld action has its reason. No permission logic of your own.

## Files other builders share

Several builders work in the same feature at the same time. So:
- Your own files only: components, hooks, store, service and mocks named after your screen (`users-*`, `roles-*`, and so on).
- Your messages go in their own file, `messages/en/settings/<your-screen>.json` (the namespace `settings.<your-screen>`).
- Your switcher variants go in `mocks/<your-screen>-variants.ts`; add one spread line for them to the feature's `mocks/variants.ts`.
- Shared files (`index.ts`, `services/index.ts`, `mocks/variants.ts`, `messages/en/dev.json`): change them only with Edit, one small insertion at a time, and Read them again just before each Edit. Never Write a shared file.
- Leave `e2e/routes.spec.ts` alone; the lead updates it.

## Commands

- Change files only with the Write and Edit tools.
- Run Bash only as single plain `node node_modules/...` commands from `apps/web`: no `npx`, `&&`, pipes, heredocs, `sed` or `python`.
- Typecheck: `node node_modules/typescript/bin/tsc --noEmit -p tsconfig.json`. Unit tests: `node node_modules/vitest/vitest.mjs run <your files>`.
- Build once, when your screen is done: `node .next-agents/lead-pw/builder-build.mjs <your-screen>` (for example `j3`). It builds the mock app into `.next-agents/<your-screen>`, waits its turn behind other builders' builds, and restores `tsconfig.json`. Do not run `next build` any other way.
- Flow spec: copy `.next-agents/w51-pw/playwright.config.ts` to `.next-agents/<your-screen>-pw/playwright.config.ts`, and change its port (below), `testMatch`, `outputDir`, project name and `CELLSCRIBE_DIST_DIR` (`.next-agents/<your-screen>`). Run `node node_modules/@playwright/test/cli.js test -c .next-agents/<your-screen>-pw/playwright.config.ts`. Leave ports 3000, 3010, 3200 and 3740 alone.
- If a command needs a permission prompt, do not wait: do it another way.
- Install, download, commit and delete nothing.

## Ports

I1 3801 · I2 3802 · J1 3803 · J2 3804 · J3 3805 · J4 3806 · J6 3807 · J7 3808 · J8 3809 · J10 3810 · J11 3811 · J12 3812 · J13 3813 · J14 3814 · J20 3815 · J21 3816
