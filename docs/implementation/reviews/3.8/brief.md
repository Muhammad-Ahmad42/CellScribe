# Batch 3.8 · the brief: V1 screens behind flags

Started on 27 Nov 2026, on the user's "go". The plan's row is 10 §4. It builds 21 V1 screens and two overlays on mock data, each behind its flag: D2, D3, D5, D6, D8 to D12, G3, H1 to H3, J5, J9, J15 to J19, K13, K14, O15 and O16.

## Way of working (the user, 27 Nov 2026)

Move fast and test lightly:
- One Sonnet builder per screen, several running at once, in waves.
- Each builder tests at 1440 and 390, with unit tests and one flow spec for its screen.
- The lead runs one final round, then a short design look.
- Fixes are rechecked where they are made.
- 10 §4 names Opus for D5, D6, D10, K13 and K14. Sonnet builds them, as fast mode asks, with extra care.

## Flags

- Each screen sits behind the flag its spec names. With the flag off, the route answers Page not found (A9) and its rail item and links are hidden; the navigation config already does this (`config/nav/*`). With the flag on, the spec's criteria pass.
- Read a flag with `useFlag` from `lib/session`. The toolbar's default release is V1, so flags are on in development. Your flow spec checks one flag-off case with the toolbar's release set to MVP.
- Parts inside a screen that wait for a later flag (V2) are left out, as each spec marks them.

## Where each screen lives

| Feature | Screens | Route file under `app/(app)/` |
| --- | --- | --- |
| `worklist` | D2, D3, O15, O16 | `w/[workspaceId]/issues/`, `episodes/[episodeId]/`; O15 and O16 open from D2 and D6 |
| `network` | D5, D6, D8, J9 | `cells/[cellId]/`, `network-health/`, `forecasts/`, `settings/sites/` |
| `changes` | D9, D10 | `changes/`, `changes/[changeId]/` |
| `ask` | D11 | `ask/` |
| `knowledge` | D12 | `knowledge-base/` |
| `reports` | G3 | `compliance-packs/` |
| `manager` | H1, H2, H3 | `manager/`, `manager/workload/`, `manager/operations/` |
| `admin` | J5, J15, J17, J18, J19 | `org/[organisationId]/single-sign-on/`, `w/[workspaceId]/settings/integrations/`, `org/[organisationId]/deployment/`, `plans/`, `licence/` |
| `field` | J16, K13, K14 | `w/[workspaceId]/settings/devices/`, `field-visits/`, `field-sessions/[sessionId]/` |

Each route file today renders `RouteStub`. Replace it with the screen, behind `RouteGate`, as G1's route does (`app/(app)/w/[workspaceId]/reports/page.tsx`).

## The look: the redesign (ADR 0023)

New screens take the redesign's look from tokens and the kit. Read `docs/design/redesign/README.md`, section "How to bring another screen to the new look":
- Never write a hex value.
- A card that needs attention takes `tone="tint"` with `edge="primary"`. A card that shows one severity takes `edge={SEVERITY_EDGE[severity]}` (`components/ui/severity-pill.tsx`).
- Card titles may carry a 20 px icon in `text-primary-text`.
- Sparklines are lines only.
- Check at 1440 and 390 in Midnight, and once in Daylight.

## Updates from step 3.6c (28 Nov 2026, the user's corrections; read before building)

- **List filters are labelled dropdowns** (P257): use the kit's `FilterSelect` (one choice) and `FilterMultiSelect` (several) from `components/ui`, as F2 and G1 do now. Never a row of chips or segmented buttons for a filter. Tabs that switch views, form choices and chart range switches stay as they are. Where your spec says "chips" for a filter, build a dropdown.
- **Stat cards:** use the kit's `StatCard` (`components/ui/stat-card.tsx`), Home's look, not a feature's own.
- **Page header:** `PageHeader` meta lines are 14 px for every page; use the component as it is.
- **The globe** shows in Daylight too (P258); nothing for you to do, but check at 1440 that text over it stays readable.
- Decision numbers: P260 is the root contract file's size exemption (the user's choice on 27 Nov 2026), not P257.

## Read first

- `CLAUDE.md`, then your spec in full.
- `docs/implementation/reviews/3.8/contract.md`, your part: your paths and generated types.
- The models:
  - E1 and G1 for a list with filters in the address and cursor paging;
  - D4 (`features/worklist`) for an issue view, its charts and O5;
  - O10 (`features/reports/components/new-report-*`) for a drawer with a form, a draft and the guard;
  - J21 (`features/admin`, `service-health-*`) for cards that fail alone;
  - I1 (`features/workspaces`) for an organisation page.
- Charts: use `components/data-viz` (TrendChart and the others there); a chart loads in its own chunk.

## Rules

- B69: dialogs and drawers load through `useOpenedPart`. B70: `FailedInPlace` for 403 and 404. B73: glyphs from `@/components/ui/icons`.
- `pathSegment` (`lib/http`) for every path segment; `displayName` (`lib/format`) for names from outside.
- Filters in the address (nuqs). Form input in React Hook Form. Only mock data.
- Confirmations only where your spec names O13 or O6. Do not add one the spec does not ask for.
- Permissions as the API reports them: a withheld action shows its reason. No permission logic of your own.
- Copy word for word from your spec and the sources. Where they give none, write it, and list it in your final message.

## Files other builders share

Several builders work in the same feature at once:
- Your own files only, named after your screen.
- Your messages go in `messages/en/<feature>/<your-screen>.json` (for example `messages/en/network/cell-page.json`).
- Your switcher variants go in `mocks/<your-screen>-variants.ts`; add one spread line to the feature's `mocks/variants.ts`. For a new feature with no `mocks/variants.ts` yet, the first builder creates it and registers it in `src/dev/toolbar/variant-catalog.ts`; the others add one line each.
- Shared files (`index.ts`, `services/index.ts`, `mocks/variants.ts`, `messages/en/dev.json`, `variant-catalog.ts`): change them only with Edit, one small insertion at a time, and Read them again just before each Edit. Never Write a shared file.
- Leave `e2e/routes.spec.ts` alone; the lead updates it.

## Commands

- Change files only with the Write and Edit tools.
- Run Bash only as single plain `node node_modules/...` commands from `apps/web`: no `npx`, `&&`, pipes, heredocs, `sed` or `python`.
- Typecheck: `node node_modules/typescript/bin/tsc --noEmit -p tsconfig.json`. Unit tests: `node node_modules/vitest/vitest.mjs run <your files>`. Lint: `node node_modules/eslint/bin/eslint.js <your files>`. Rule checks: `node ../../scripts/checks/run-checks.mjs <your files>`.
- Build once, when your screen is done: `node .next-agents/lead-pw/builder-build.mjs <your-screen>`. It builds the mock app into `.next-agents/<your-screen>`, waits its turn behind other builders, and restores `tsconfig.json`.
- Flow spec: copy `.next-agents/w51-pw/playwright.config.ts` to `.next-agents/<your-screen>-pw/playwright.config.ts`, and set its port (below), `testMatch`, `outputDir`, project name and `CELLSCRIBE_DIST_DIR`. Leave ports 3000, 3010, 3200, 3740 and 3900 alone.
- If typecheck fails only outside your files, other builders are at work: wait a minute and run it again. Do not fix other people's files.
- If a command needs a permission prompt, do not wait: do it another way.
- Install, download, commit and delete nothing.

## Ports

D2 3821 · D3 3822 · D5 3823 · D6 3824 · D8 3825 · D9 3826 · D10 3827 · D11 3828 · D12 3829 · G3 3830 · H1 3831 · H2 3832 · H3 3833 · J5 3834 · J9 3835 · J15 3836 · J16 3837 · J17 3838 · J18 3839 · J19 3840 · K13 3841 · K14 3842 · O15 3843 · O16 3844
