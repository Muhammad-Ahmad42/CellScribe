# ADR 0019 · The analysis flow (batch 3.3)

- **Status:** accepted by the user on 26 Nov 2026, with the batch 3.3 report and P189 to P207 as recommended (02c §13; `reviews/3.3/report.md`).
- **Scope:** the first fixes B69, B70 and B73; E1 to E5 and D7; the overlays O5, O8, O9 and O11. The user said "go" on 26 Nov 2026. No new package.
- **Routing:** the user changed the model routing on 26 Nov 2026, during the batch (ADR 0002). The contract, wave 0 and E2, E3 and O11 ran on Opus. E1, E5 and the overlays' first pass ran on Sonnet, and from then on every builder ran on Sonnet, one screen or overlay per run.

## Decisions

1. **A part a person opens loads through `lib/chunks`, never bare `lazy`** (B69).
   - From a plain trigger (the frame's five menus and the menu sheet), `useArmedPart(chunk, failed)` loads the code on the first press. A failed load says so in a toast, keeps the trigger, and the next press asks again.
   - From the page (the three reject dialogs, D4's and F5's editors, O5, O8, O9, O11, E4's Replace), `useOpenedPart(chunk, { open, failed, onFailed })` loads as the part opens. A failed load says so in a toast and closes the part.
   - A8 and A9 in place load through `InPlace`, which shows an error with Retry if their code fails (P195).
2. **One in-place part** (B70). `FailedInPlace` and `showsInPlace` from `components/feedback/failed-in-place` serve every page whose main read answers 403 or 404, the route gate included. `fillTemplate` from `lib/format` is the one message filler; `fillWords` and the account's `fill` alias it.
3. **Every icon is its own export** (B73). `<Icon glyph={checkGlyph} />` replaces the name string, so a page carries only the icons it draws. `/sign-in` fell from 304.1 to 298.8 KB.
4. **The runs data layer is one service shared by E1, E2, E4, E5 and E6.** It has `listRuns`, `getRun`, `startRuns`, `cancelRun` and `retryRun`.
   - In the mock, a started run walks one step every 1.5 s, raises `job.progress` for its run, and tells the service's `subscribe`. E5 follows the event, not a timer.
   - The mock start checks as the API will (31 days at most, a load for every day, known cells). A fixture run joins the walk on its first cancel or retry, so every E5 state can be reached from the switcher.
5. **Cancel and retry are guarded by the run's state, not If-Match** (P190). A run's version moves with every step; a command on a run that ended answers 409, and the page reads the run again.
6. **O11 lives in the workspace layout, outside `template.tsx`**, so it stays open across pages. Its panel's code loads only while it is open.
7. **O5 opens from the address** (`?figure=<factId>`). The route pages of D4, E6 and F5 mount it from `@/features/worklist`. An opener only sets the parameter; closing removes it and returns focus to the opener.
8. **Every API path segment goes through `pathSegment`** (`lib/http`), which refuses empty and dot-only IDs (security W1). File names are shown through `displayName` (`lib/format`), without direction marks (security W2).
9. **A download's error answer is read back as problem+json** before it is mapped, so O9 keeps the type, the trace and the roles (security F1).
10. **The contract** gains 16 paths and 68 schemas, all additive: runs, files, load days, loads with their cells and rejects, groups, KPIs, causes, fault signatures and their issues, and facts with their rows. The points no source settles are P189 to P194.

## Approved with the report, 26 Nov 2026

- **P189 to P194:** the contract's open points (O8's `not_sure`, cancel and retry by state, `/load-days`, D7's sub-path, `grain`, the web's own reason for links).
- **P195:** what a part says when its code fails to load.
- **P196 to P206:** choices made while building where a spec was silent or two sources disagreed.
- **P207:** an audit event for a report download.
- **Also approved:** E5's steps done by the load keep the load's time, and its failed banner keeps "Start a new analysis" (both go into E5's spec); 3.4 follows the new routing; the old icon table `icons/glyphs.ts` stays removed.

## Consequences

- A new dialog, menu or editor uses `useOpenedPart` or `useArmedPart` with its feature's failure copy.
- A new page with a main read uses `FailedInPlace` for 403 and 404.
- A new http service builds its path with `pathSegment`; a file name from another person goes through `displayName`.
- A new switcher state that changes neither the load nor the run read joins the "elsewhere" list of `analyses-services.mock.test.ts`.
- A builder runs on Sonnet, one screen or overlay per run (ADR 0002).
