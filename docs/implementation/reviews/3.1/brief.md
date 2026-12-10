# Batch 3.1 · the brief for the screen builders

Batch 3.1 builds the six designed screens, A1, D1, E6, D4, E7 and F5, with O7, the reject dialog they share [10 §4]. The plan's row is 10, line 55.

It is done when:
- every acceptance criterion of the seven specs passes;
- every state of each spec can be reached through the scenario switcher;
- the five widths 1440, 1280, 1024, 768 and 390 behave as each spec's §10 says;
- the 26 captures match backlog B3's corrected set within 0.1 % [11 · Pixel diff].

## Read first

- `CLAUDE.md`, then the skills in `.claude/skills/`: `build-screen`, `reference-design`, `ui-kit`, `mock-api`, `motion-and-effects`.
- How the frame and data layer are used: `reviews/2.5/brief.md`, `reviews/2.4/brief.md` (its rules hold here too), ADR 0014 and ADR 0015. ADR 0010 rule 1 places shared overlays: O7 lives in `components/overlays`, its data in `lib/approvals` (06 Q20). O7's spec still calls this open; ADR 0010 settles it.
- Your specs in full, and `11-test-plan.md`'s pixel-diff table. Its capture settings are approved (P119):
  - release V1, with `field` and `manager_pages` off;
  - on E7, `change_proposals` on;
  - the reference Manager in North region (`meFixtures.twoWorkspaces`);
  - `clockFixtures.referenceMorning`, held by Playwright's clock;
  - the toolbar hidden and the Demo data badge masked.
- 06 §2 to §12, 06d (the lint rules) and 05 §10 (the kit). Search the kit before writing a part: `apps/web/src/components/{ui,layout,feedback,overlays,data-viz}`.
- The contract: `packages/contracts`, as W15 left it. Services use the generated types; never edit generated files.

## Who owns what

Paths are under `apps/web/src/` unless they say otherwise.

| Worker | Owns |
| --- | --- |
| W14 · reference | B3: `scripts/reference/capture-corrected.mjs`, `scripts/reference/lib/corrections.mjs`, `reference/screenshots-corrected/` (written only by that script) |
| W15 · contract | `packages/contracts/**` |
| W16 · sign-in | A1: its route page under `app/(auth)`; A1's parts in `features/account` (the sign-in form, the company sign-in block, `mocks/variants.ts`); A1's keys in `messages/en/auth.json`; any change A1 needs in `lib/session` |
| W17 · home and results | D1's and E6's route pages; the features `home`, `analyses` and `reports`, with their services, stores, fixtures, `mocks/variants.ts` and message files; `lib/format/` |
| W18 · worklist and O7 | D4's route page; the feature `worklist`: D4, D1's top issues, and E6's episodes, issues and notes; O7: `components/overlays/reject-dialog.tsx` and `lib/approvals/`; `messages/en/worklist.json` and O7's keys |
| W19 · approvals and replies | E7's and F5's route pages; the features `approvals` (E7 and D1's "Waiting for you" card; keep batch 2.5's count working) and `email-agent` (F5); their message files |
| W20 · visual QA | `scripts/reference/capture-screens.mjs` and its masks; the cross-screen browser checks |

Already set up for you, so do not re-create it:
- the data sources `analyses`, `reports`, `worklist` and `emailAgent` in `config/data-source.ts`;
- one `mocks/variants.ts` per feature, which the scenario switcher lists. Fill only your own feature's.
- `react-hook-form` 7.92.0, `nuqs` 2.10.3 and `dompurify` 3.4.18, installed with the user's approval on 23 Nov 2026. The root layout wraps its children in nuqs' `NuqsAdapter`.
- the session shape `designedShellChanges`: the designed shell with `change_proposals` on, for E7's captures.
- A1 is built (W16). Its files are W16's.

More owners:
- **`lib/forms/` (W18):** a small resolver from `lib/zod` schemas to React Hook Form. There is no `@hookform/resolvers`. W19 uses it for F5's editor; if it is missing when you get there, build the editor last.
- **`components/ui/safe-email-body.tsx` (W19):** with DOMPurify, as 06 §16 and P131 describe it.

## How data is read (P155, approved 23 Nov 2026)

D1 and E6 read per card, as their specs have them. ADR 0010 R3 is amended to apply only where one part mixes modules.
- Each read's envelope carries a server-set `checked_at`. The store keeps it for the stale state; the web never stamps its own time.
- No card gates another: a route must not await its cards' reads together. On E6, the run read alone gates the page (not found or no access is the whole page's state); episodes, notes and the report fail as parts.
- One timeout constant in the service layer. A timeout maps to that card's error state.

## Interfaces between workers

Use these names. You may add to them, but do not rename them.

- **O7 (W18 builds it first).** `RejectDialog` in `components/overlays/reject-dialog.tsx`:
  - It is presentational. Props: the subject, the reasons, the write's status, `onSubmit({ reasonCode, note })` and `onClose`.
  - The reason list of P100 is in `lib/approvals`, with the O7 spec's copy.
  - The opener's own store sends the decision through its own service.
  - W19 wires reject last. If O7 is missing when you get there, finish the rest and say so in your report.
- **D1** (route page by W17) composes four features' public entries:
  - `home`'s header and `analyses`' load parts (W17's own);
  - `reports`' latest report card (W17's own);
  - `WaitingForYouCard` from `@/features/approvals` (W19);
  - `TopIssuesCard` from `@/features/worklist` (W18).
- **E6** (route page by W17) composes:
  - `analyses`' header and stat cards, and `reports`' card and download buttons (W17's own);
  - `EpisodesSection`, `RunIssuesTable` and `RunNotesTable` from `@/features/worklist` (W18).
- **The props of the cross-feature parts** (all four above):
  - Each takes `workspaceId`, plus `runId` on E6, and the words it needs from its server parent.
  - Each reads its own store through its own hooks.
- **`lib/format/`:** W17 creates `index.ts`. Others add their own file and append one export line to the index. Read the index again just before editing it, and never rewrite it.
- **Navigation entries already exist** (batch 2.4). Change only your route's entry, for a query key its spec needs.

## Rules that matter most here

- **The data path is fixed:** fixtures → mock service → store → hooks → component. Only `.http.ts` services reach Axios. Each service has a `.mock.ts` and an `.http.ts` twin.
- **The kit stays as built.** A change to an existing kit file must be additive: a new variant or prop, never a renamed or removed one. Read the file again just before editing it, since another worker may have changed it. List every kit change in your report; the lead checks the gallery afterwards.
- **Pixel match first, then widths.** Match the 1440 reference in both themes. Then make the other widths follow the spec's §10.
  - Compare with the harness: `node scripts/reference/capture-screens.mjs --dist=.next-agents/<your id> --port=<your port> --only=<board slug> --out=<a folder outside the repository>`.
  - It runs Playwright's bundled Chromium, as the references were taken. Chrome draws text differently, by about 0.9 %, so never judge pixels on Chrome.
  - `scripts/reference/screen-states.json` says how each state is reached. Correct your own screens' entries to match what you built, reading the file again just before each edit; leave the other entries alone.
- **Reasons on O7:** a note uses P100's list (D4's four reasons plus "Not a real issue"). A reply keeps F5's own list, as O7 §6.2 has it.
- **The budget:** each route stays under 300 KB of JavaScript (gzip, first visit; P147). Keep dialogs, menus and anything below the fold that needs code lazy. The lead measures it.
- **Mock builds go to your own folder:** `CELLSCRIBE_DIST_DIR=.next-agents/<your id> NEXT_PUBLIC_CELLSCRIBE_DATA_SOURCE=mock NEXT_TELEMETRY_DISABLED=1 node node_modules/next/dist/bin/next build`. A build rewrites `apps/web/tsconfig.json`, so restore it afterwards: `git show :apps/web/tsconfig.json > apps/web/tsconfig.json`.
- **Browser tests:**
  - Run them through a Playwright config outside the repository that imports `apps/web/playwright.config`, uses `channel: "chrome"`, your own port and your own dist folder.
  - The project's `playwright.config.ts` stays as it is.
  - Name tests by the spec's acceptance criteria, as the specs give the titles.
- **What you may not do:**
  - install anything, commit anything, or edit a file another worker owns;
  - run `npx`, `curl`, `wget`, `pnpm add`, `pnpm dlx` or any command with `-g` (use `--grep`, not `-g`, for Playwright);
  - run `scripts/checks/js-budget.mjs` or `live-build-check.mjs`, since they share one folder; the lead runs them.

## Checks before you report

From `apps/web`:
- `node node_modules/eslint/bin/eslint.js --max-warnings=0 <files>`
- `pnpm run --silent typecheck`
- `pnpm exec vitest run`
- `pnpm exec prettier --check <files>`

From the root: `node scripts/checks/run-checks.mjs <files>`.

## Report, under 450 words

- the files you wrote, and each kit file you changed;
- the test counts, and each acceptance criterion with no test, and why;
- your pixel results, if the harness was ready;
- each decision you need, with options and a recommendation;
- each place a source is unclear or contradicts another.
