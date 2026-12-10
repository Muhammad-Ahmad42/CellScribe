# Batch 3.3 · the brief: the analysis flow

Started on 26 Nov 2026, on the user's "go". The plan's row is 10 §4. It builds:

- the first fixes: the parts a person opens on `lib/chunks` (B69), one shared "in place" part (B70), the icon tables split per page (B73, P188);
- E1 Analyses, E2 Start analysis, E3 Upload files, E4 Data health check, E5 Analysis progress, D7 Fault signatures;
- the overlays O5 Figure source, O8 Cause feedback, O9 Export and O11 Upload progress.

It is done when every acceptance criterion of those specs passes, every state is reachable through the scenario switcher, the six widths behave as each §10 says, upload to results runs on fixtures (E3 → O11 → E4 → E2 or E4's Continue → E5 → E6), and O11 stays open across pages.

## Read first

- `CLAUDE.md`; the skills `build-screen`, `mock-api`, `ui-kit`, `motion-and-effects`, `reference-design`.
- Your specs in full. Then `reviews/3.2/brief.md` ("Rules added since 3.1", "Interfaces") and `reviews/3.1/brief.md` ("Rules that matter most here", "What you may not do", "Checks before you report"); ADR 0014 to 0018.
- E6 and D4 as built are the models: `features/analyses` (E6's run page, its chunks, `run-store`, `runs-service`), `features/worklist` (D4, the issue store, `issues-service`), their e2e files. B5 and B6 (`features/workspaces`, `features/admin`) show 3.2's forms, drafts, the guard and the in-place errors.
- The contract, as the contract keeper leaves it. Use the generated types; never edit generated files.

## Who owns what

Paths are under `apps/web/src/` unless they say otherwise. Two builders at a time.

| Wave | Worker | Model | Owns |
| --- | --- | --- | --- |
| 0 | W28 · contract | Opus | `packages/contracts/**`: the paths and schemas of the specs below that the contract lacks |
| 0 | Lead | Opus | B69, B70, B73; the kit; the workspace layout's slot for O11; the runs data layer (`runs-service` list, start, cancel, retry, their mock state and fixtures), shared by E1, E2, E4 and E5 |
| 1 | W29 · start and upload | Opus | E2, E3, O11: their pages; `features/analyses` start form, upload page, `files-service`, `uploads-store`, `upload-progress-*`, `lib/file-checks.ts`; `e2e/e2-*`, `e3-*`, `o11-*` |
| 1 | W30 · runs | Sonnet | E1, E5: their pages; `features/analyses` runs list, run progress page, `runs-store` (the list), the run store's events; `e2e/e1-*`, `e5-*` |
| 2 | W31 · data health and signatures | Sonnet | E4, D7: E4's page and `features/analyses` data health parts, `loads-service` (`cells`, `rejects`); D7's page and `features/worklist` fault signatures; `e2e/e4-*`, `d7-*` |
| 2 | W32 · overlays | Sonnet | O5 and O8 in `features/worklist` (O5 mounted by D4's, E6's, F5's and G2's routes from the feature's entry; openers only set `?figure=`), O9 in `features/reports`; `e2e/o5-*`, `o8-*`, `o9-*` |

Copy: each worker appends its own keys to the feature's message file (`analyses.json`, `worklist.json`, `reports.json`); variant names go to `messages/en/dev.json`.

## Interfaces

- **Runs.** `runsService.list`, `start`, `get`, `cancel`, `retry` (lead, from the contract) with their mock state: a started run walks its steps on the mock clock and raises the run events E5 follows; `start` refuses a range whose days hold no load. E2 and E4's Continue call `start` and open E5; E5 opens E6 when the run is done.
- **Uploads.** One uploads store in the workspace's registry (W29). O11's host is exported from `features/analyses`' entry; the lead places it in the workspace layout, outside `template.tsx`, so it stays open across pages. E3 adds files, O11 shows them, E4's "Replace" (W31) asks O13 and then calls the same store's `add`.
- **Loads.** `loadsService.get` exists; W31 adds `cells` and `rejects`. A finished upload names its load; E3 and O11 link to E4 with it.
- **Figure source.** `?figure=<factId>` on the page's address opens O5 (W32). D4, E6 and F5 already set it; their route pages mount O5 from `@/features/worklist`. G2 is batch 3.5.
- **Drafts and the guard.** E2's form uses `useDraft` and `useUnsaved` (3.2). E3's queued files are not a draft (files cannot be kept); leaving with files waiting asks through the guard.
- **Data routes.** E1, E2, E4, E5 and D7 join `scripts/checks/data-routes.json` (the lead).

## Rules added since 3.2

- The web app's modules are marked as having no side effects (P187): a module that must run for its effect is named in `apps/web/package.json`.
- A part a person opens (a dialog, a menu's body, an editor) loads through `lib/chunks` with its own error, never bare `lazy` (B69).
- A page whose main read answers 403 or 404 shows `components/feedback/failed-in-place` (B70).
- A form stays busy until it has left; its fields are read-only, not disabled, while busy; a refused field takes focus once the form is idle (`useFocusWhenIdle` from `@/lib/forms`).
- A dialog taller than the window scrolls as a whole; rows that scroll inside a dialog keep `min-h-dialog-body-min` while nothing else needs the room.
- Nothing here reaches a real server or sends a real file anywhere: every service is mock; uploaded files stay in the browser's memory.

## Report, under 400 words

As 3.2's brief: files, shared files touched, kit changes, test counts, criteria with no test and why, decisions needed, unclear sources, anything done by shell that skipped the hooks, any denied command.

## Built in wave 0 (read before you start)

- **B69.** A part a person opens loads through `lib/chunks`, never bare `lazy`: from a plain trigger with `useArmedPart(chunk, failed)` (`components/overlays/use-armed-part.ts`, the frame's menus use it); a dialog or editor opened from the page with `useOpenedPart(chunk, { open, failed, onFailed })` (`components/overlays/use-opened-part.ts`, the reject dialogs and editors use it). A failed load says so in a toast and closes; the copy is the feature's own (`reject.openFailed`, `shell.frame.menuFailed`).
- **B70.** A 403 or 404 on a page's main read shows `FailedInPlace` from `components/feedback/failed-in-place` with `showsInPlace(error)`; it loads A8 or A9 through `InPlace` (`components/feedback/in-place.tsx`). `fillTemplate` from `@/lib/format` is the one message filler.
- **B73.** Icons are named exports: `import { checkGlyph } from "@/components/ui/icons"` and `<Icon glyph={checkGlyph} />`; `IconButton`, `Button` and the kit take `icon={checkGlyph}`. There is no icon name string any more.
- **The contract (W28).** 16 new paths, all in `packages/contracts/openapi/paths/`: runs (list, start, cancel, retry), files (`POST …/files` multipart with 409 duplicate, 413, 415; `GET …/files/{fileId}`), `GET …/load-days`, `…/loads/{loadId}` with `/cells` and `/rejects`, `…/groups`, `…/kpis`, `…/causes`, fault signatures and their issues, `…/facts/{factId}` (410 once removed) and `/rows`. Use the generated types and the enum arrays (`runStepKeyValues` and the like) from `@cellscribe/contracts`.
- **The runs data layer (`features/analyses`).**
  - `services/runs-service.ts`: `listRuns(ws, filters)`, `getRun`, `startRuns(ws, request, { idempotencyKey })`, `cancelRun`, `retryRun`, `subscribe`. Filters: `state` (`running` also matches queued and stopping), `trigger[]`, `day`, `cursor`, `limit`.
  - Schemas: `run-schema.ts` (the run with `steps`, `files`, `scope`, `trigger`, `allowed_actions`, `withheld_actions`), `run-parts-schema.ts`, `run-list-schema.ts`, `run-command-schema.ts`.
  - The mock: `mocks/started-runs.ts` holds the runs started in the tab. Each walks one step every `STEP_MS` (1.5 s), raises `job.progress` (`resource_type: "run"`) and tells `subscribe`. `startRuns` checks as the API does (`mocks/start-runs.ts`: 31 days at most; a load for every day from 19 Oct to 18 Nov 2026, so 19 Nov is refused; cell names `NR_0001_1` to `NR_4999_3`). Cancel moves a run to `stopping`, then `cancelled` after the step. Retry restarts the failed step. A fixture run joins the walk on its first cancel or retry. Variant `runWillFail` fails a started run at its third step, once.
  - Fixtures: `runs.fixtures.ts` (the 17 Nov run, done, running, failed, replaced and the rest, with steps from `run-steps.fixtures.ts`), `run-list.fixtures.ts` (E1's six rows, `listItemOf(run)`), `run-commands.fixtures.ts` (the start request and answer, `runRefusals`, `runStateConflicts`).
  - Tests: `services/runs-service.mock.test.ts` and `runs-service.http.test.ts`. Reset with `resetStartedRuns()` and give each start its own key.
- **The data routes.** E1, E2, E4, E5 and D7 are now in `scripts/checks/data-routes.json`.
- **The O11 host.** Export it from `@/features/analyses` as `UploadProgressHost`, with the server-side words builder it needs. The lead places it in `app/(app)/w/[workspaceId]/layout.tsx`, outside `template.tsx`. Do not edit the layout.
- **Shared files.** `features/analyses/index.ts`, `messages/en/analyses.json` and `messages/en/dev.json` are edited by two workers at a time. Change them with the Edit tool only, never through the shell, so a stale copy is refused.
