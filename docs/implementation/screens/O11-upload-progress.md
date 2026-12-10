# O11 · Upload progress

Step 1C · 20 Nov 2026. Sources in brackets use the tags of 06, line 5, with [PLAN · heading] for the Product plan and [ARCH · heading] for the System Architecture. **Confirmed**, **inferred**, **proposed** and **decision** mean what they mean in 02.

## 1. Identity

| | |
| --- | --- |
| ID and name | O11 · Upload progress [INV · O11] |
| Opened from | E3's primary "Upload", when the first file starts [E3 §7, §9]; E4's "Replace", after O13's short form [E4 §7]. Passed nothing: it reads the uploads store [E3 §9]. Its host sits in the workspace layout, outside `template.tsx`, so it stays open across the workspace's pages [C1 §4.3; 06 §4] |
| URL state | None [06b · O11]. It lives as long as the uploads store: page changes keep it; a reload, a workspace switch (O1's full reload) or the end of the session clear it, since no file or workspace data is kept in browser storage [E3 §6; ADR 0004] |
| Release | MVP, no flag [INV · O11] |
| Label | confirmed [INV · O11: "Each file's progress and checks; it stays open while the person keeps working"]. The rows and their copy are E3's [E3 §8]; the limits are approved (P63). The docked, non-modal form and the kit part it needs are approved, P104 |
| Can see it | `files.upload`: WA and EN [07b · 4; 06b · O11] |
| Can act on it | Stop and Retry: `files.upload`. "Check data health": `loads.read`. "Open file formats and mapping": `sources.read`. Show, hide, close, "Clear finished" and "Open Upload files": anyone who sees it. The web never compares roles [0009 · C13] |

## 2. Reference

Not designed. The rows are E3's, which follow the Inputs board's Upload section [board inputs · Upload; E3 §2], in a compact form for a narrow panel. The panel follows the Glass board, "Glass is for layers that float" [board glass], and the Dialogs board's session-ending bar, a glass dialog that floats with no scrim [board dialogs-and-feedback · Session ending].

- Boards: `reference/extracted/boards/inputs.html` (Upload: file rows, Progress, the "Duplicate" pill); `glass.html`; `dialogs-and-feedback.html` (session ending, toasts).
- Screenshots: `reference/screenshots/inputs--midnight.png`, `inputs--daylight.png`; `glass--midnight.png`; `dialogs-and-feedback--midnight.png`.

## 3. Purpose, entry points and exits

Show each file of the current upload with its progress and its checks, in a corner panel that stays open while the person moves around the workspace [INV · O11; INV · E3].

- **What it lists.** The files sent from E3 or E4 in this visit, in the order sent: waiting their turn, uploading, checking, then their final state, with E3's words [E3 §8]. Files the browser refused before sending stay on E3 only (inferred: they were never sent).
- **Limits** (approved, P63): CSV or XLSX, up to 50 MB a file and 10 files at a time, with the edge proxy's limit set to match [07 §12].
- **Closing** hides it; the uploads go on and E3's rows keep showing them [E3 §9].
- **Entry points.** E3 and E4, as above.
- **Exits.** E4 for a file's load; J8 for a file whose columns are not recognised; E3 through "Open Upload files". O11 stays open over each of them.

## 4. Layout

**Kind and size.** A non-modal glass panel docked at the bottom inline-end corner: the proposed `DockedPanel` (section 5). `w-full max-w-dialog` (440), `glass rounded-lg p-4 gap-3`, 20 from the viewport's edges (`--spacing-dialog-viewport`), at `z-(--z-sticky)`, below the dialog layer, so a modal dialog's scrim covers it [05b; C1 §4.2]. It never dims the page and never takes focus on its own. It sits in a fixed layer, `fixed inset-0 flex items-end justify-end p-dialog-viewport pt-topbar-app pointer-events-none`, with the panel `pointer-events-auto max-h-full flex flex-col` and its body `min-h-0 overflow-y-auto`, so it never covers the top bar and needs no new value.

Two forms: **expanded** (head, body, foot) and **collapsed** (the head alone, at least 48 high, `min-h-bar`).

1. **Head.** A row, space between, gap 12, centred: the title block with `h2` "Uploads" (`text-dialog-title`) over the summary (Mist 13/20, tabular); at the end the small IconButtons "Hide files" (`chevron-down`) or "Show files" (`chevron-up`), and "Close uploads" (`x`), pulled into the corner with `-mt-1 -me-2`.
2. **Body**, expanded only: a `ul`, each row `py-3` with a hairline above all but the first:
   - a grid of a 24 column and the rest, gap 12: the file icon (20, Mist), then a stack, gap 6;
   - line 1: the name (500, truncated with a tooltip) and its size ("4.2 MB", Mist 12/16, tabular), space between; for a replacement, a Mist 12/16 line "Replaces {file}" (inferred, from E4);
   - the Progress (6 high) while the file uploads or is checked;
   - line 3: the status at the start, the row's one action at the end; the action wraps under the status when they do not fit.
3. **Foot**, expanded only, above a hairline, `pt-3`, a row that wraps, gap 12: the Mist 12/16 limits line; at the end tertiary sm "Clear finished" once a row has finished, and tertiary sm "Open Upload files" when E3 is not on screen.

Daylight keeps the geometry on solid surfaces [05 §7].

## 5. Components

- Kit [components; 05 §10]: `Progress`, `Pill` (warning, critical, success), `Button` (secondary sm, tertiary sm), `IconButton` (sm), `Tooltip`, `Toast`, `VisuallyHidden`, `ActionButton` [06 §8].
- **`DockedPanel`** (`components/overlays`; approved, P104; it joins the gallery before O11 uses it).
  - Purpose: a non-modal glass panel docked at the bottom inline-end corner that stays open across pages while the person keeps working; it never dims the page or traps focus.
  - Variants: `expanded` and `collapsed`; a phone form that spans the width above the bottom bar (section 10).
  - Form, from existing tokens only: `glass rounded-lg p-4 gap-3`, `max-w-dialog`, the corner offset `--spacing-dialog-viewport`, stacking `z-(--z-sticky)`; title `text-dialog-title`; the head's IconButtons `-mt-1 -me-2`; collapsed `min-h-bar`.
  - Behaviour: a `section` landmark, not a Radix dialog; the toggle carries `aria-expanded`. While a modal dialog, the drawer or the sheet is open, it keeps its fill without its blur, as the glass top bar does under P56, so no point stacks more than two blurred layers [MP 6.12] (inferred).
  - Extends: the Dialogs board (the glass dialog and the session-ending bar) and the Glass board.
- Icons, proposed for step 2.2 [05 §9]: the board's file icon (likely `file-spreadsheet`), `chevron-down`, `chevron-up`, `x`, `circle-stop` (Stop), `rotate-cw` (Retry), `circle-check`, `circle-x`, `triangle-alert`.
- Code home: feature `analyses`, which owns O11 [06 §2.2]. `components/upload-progress-host.tsx`, exported through the feature's public entry so the workspace layout places it as it fills C1's slots [C1 §4.3; 06 §2.3]; `upload-progress-panel.tsx`, `upload-progress-row.tsx`, `upload-progress-summary.tsx`. E3's `store/uploads-store.ts` gains `visible` and `collapsed` (inferred); E3's `services/files-service.ts`, `hooks/use-uploads.ts` and `lib/file-checks.ts` serve it. The store sits in the workspace layout's registry, so it outlives E3's route [06 §6.3] (O11-Q3). Copy namespace `analyses`.

## 6. Data

| Field | Type | Unit | Format | Endpoint | Fixture |
| --- | --- | --- | --- | --- | --- |
| Rows | the uploads store's rows: `{ key, name, size_bytes, state, percent, step, file_id, load_id, health_score, days, reason, existing, replaces }` | bytes; % | section 4; sizes in MB with one decimal | E3's: the browser's progress while bytes are sent, then `GET /v1/workspaces/{ws}/files/{fileId}` (**inferred**) on each `job.progress` that names the file [E3 §6; 06 §6.5] | `features/analyses/mocks/files.fixtures.ts` · `filesFixtures.progressScript`, `.accepted` (KPI_NR_17Nov.xlsx, 4.2 MB), `.loaded`, `.rowsRejected`, `.formatNotRecognised`, `.duplicate` |
| Upload | multipart `file`, `replaces_load_id` from E4 | — | — | `POST /v1/workspaces/{ws}/files` [DID · Endpoints], one `Idempotency-Key` per file, reused on its retries [E3 §7]; the body **inferred** | — |
| Step | `waiting_for_scan`, `checking_file`, `mapping_columns`, `loading_rows`, `scoring_health`; or the final state `infected` | — | "Scanning the file", "Checking the file", "Checking columns", "Loading rows", "Scoring data health"; infected: "Not loaded. The file didn't pass the security scan." Every upload is scanned before parsing; a scanner that is down fails closed, so the row stays at "Scanning the file" (ADR 0010 · E3-Q2) | the job's `step` [07b · 2] | `filesFixtures.progressScript` |
| Limits | `{ media_types, max_bytes, max_files }` | bytes; files | "CSV or XLSX · up to 50 MB a file · 10 files at a time" | published with the contract (**inferred**, E3-Q5); the values approved, P63 | `filesFixtures.limits` |
| Replacement | `replaces { file_name }` | — | "Replaces {file}" | what E4 passes to the store (**inferred**) | set in the test, from E4's replacement of a current file [E4 §7] |
| Where the person is | E3 on screen or not | — | the form and "Open Upload files" | the route's navigation entry [06 §3.2] | — |
| Session | capabilities | — | the gates on row actions | `GET /v1/me` | `lib/session/mocks/me.fixtures.ts` · `meFixtures.engineerNoApprovals` (E3's), `.workspaceAdminOnly` |
| Error | `AppError` | seconds | E3's row lines; the toasts | problem+json [06 §6.2] | `lib/mock/problem.fixtures.ts` · `problemFixtures.rateLimited`; `filesFixtures.tooLarge`, `.wrongType` stay on E3 |

- **Mock rule.** E3's mock answers by the file's name, so each row state can be reached in O11 with the same test files: `16Nov` is a duplicate, `bad-rows` has rows rejected, `unknown-format` is not recognised, any other name loads [E3 §6].
- **Order.** Files go one after another in the order sent; one file's server steps overlap the next file's upload [E3 §6].
- **Live updates.** The store follows `job.progress` for its files' jobs and `reset` [06 §6.5; 07 §8].
- **Scenarios.** default; slow (progress plays slowly); error (5xx on the upload, through E3's rows); no permission (O11 never opens). Empty, partial and stale do not apply.

## 7. Actions

| Action | Trigger | Result | Permission | Confirmation | Success feedback | Failure feedback |
| --- | --- | --- | --- | --- | --- | --- |
| Hide files, Show files | The head's toggle | Collapses to the head, or expands; the choice holds across pages (inferred) | — | none | The toggle's name and `aria-expanded` change | — |
| Close | "Close uploads" | Hides O11; the uploads go on, and E3's rows keep showing them [E3 §9]; the next "Upload" or "Replace" opens it again | — | none: nothing stops | The status says "Uploads go on. Open Upload files to follow them."; focus moves to the start of `main` (inferred) | — |
| Stop an upload | IconButton sm "Stop uploading {name}", while its bytes are sent | Cancels the request; the row goes, here and on E3 [E3 §7] | `files.upload` | none: nothing has reached CellScribe | The status says "Upload stopped · {name}" | When CellScribe received the file first, the row stays and shows its state |
| Retry an upload | Secondary sm "Retry", after a dropped connection or a server problem | Sends the file again with the same key [E3 §7] | `files.upload` | none | The progress starts again | The row's line again |
| Check data health | Tertiary sm on a loaded, rejected or duplicate row | Opens E4 for the file's load; for a duplicate, the earlier load [E3 §7] | `loads.read` | none | E4 opens; O11 stays | Disabled with its reason |
| Open file formats and mapping | Tertiary sm on a row whose format is not recognised | Opens J8 [06b · J8] | `sources.read` | none | J8 opens; O11 stays | Disabled with its reason |
| Clear finished | Tertiary sm in the foot | Takes loaded, refused and failed rows off, here and on E3; O11 closes when no row is left (inferred) | — | none: the files stay in CellScribe | The rows go | — |
| Open Upload files | Tertiary sm in the foot, off E3 | Opens E3 | `files.upload` | none | E3 opens, and O11 takes its E3 form (approved, P104) | — |

## 8. States

| State | When | Exact copy | Scenario |
| --- | --- | --- | --- |
| Uploading | a file is sent or checked | Head "Uploads"; summary "Uploading {done} of {count}", such as "Uploading 1 of 3". Rows: "Uploading · 64%"; the step, "Checking columns"; "Waiting to upload" in Mist for a file not started (E3 calls it "Ready" before the upload starts [E3 §8]). Buttons "Hide files", "Close uploads". Foot "CSV or XLSX · up to 50 MB a file · 10 files at a time" | slow |
| Collapsed | hidden by the person, or on E3 (approved, P104) | The head alone: "Uploads" · "Uploading 1 of 3"; "Show files" | default, on E3 |
| Finished rows | a final state | E3's words exactly: success pill "Loaded" with "Data health {score} of 100 · {day}"; warning pill "Duplicate" with "Already loaded on {date} at {time}, so it was refused"; critical pill "Failed" with "CellScribe doesn't recognise this file's columns.", "The file couldn't be read: {count} rows were rejected.", "Couldn't finish checking this file. Reference {traceId}.", "The connection dropped. Try again; the file won't be loaded twice." or "The server ran into a problem. Try again; the file won't be loaded twice." [E3 §8] | default, with E3's test files |
| All finished | every row is final | Summary "{loaded} of {count} files loaded", then " · {failed} failed" with `circle-x` in `critical` and " · {refused} refused" with `triangle-alert` in `warning` when there are any; "Clear finished" shows | default |
| Replacement | from E4 | The row's line "Replaces {file}"; E4 shows its own toasts once the file loads [E4 §7] | E4's Replace |
| Rate limited | 429 on an upload | E3's alert toast "Too many requests. Try again in {seconds} seconds."; the row goes back to "Waiting to upload" [E3 §8] | `problemFixtures.rateLimited` |
| Failed while closed | a file fails while O11 is hidden | Alert toast "{name} failed. {line}" with "Show uploads", which opens O11 expanded (approved, P104) | error, after Close |
| Session ended | 401 | A6 replaces the page; O11 goes with the store; files not yet received are chosen again after signing in [E3 §8] | the toolbar's "end the session" |
| No permission | no `files.upload` | O11 never opens: E3 shows A8 and E4's "Replace" is disabled [E3 §8; E4 §8] | no permission |
| Not applicable | Loading, Empty, Error as a whole, Partial data, Not enough data, Stale, Waiting for approval, Validation, Offline | O11 reads only the uploads store: it opens with a row and closes when the last row is cleared; failures belong to rows; type and size are checked on E3 before sending; offline is the field app's [06 §9] | — |

## 9. Overlays and emails

- No overlay of its own. It floats over every page of the workspace. A modal dialog or drawer (O9, O10, O13, O14) covers it with its scrim, and O11 keeps its fill without its blur meanwhile (section 5).
- A workspace switch reloads the page [06b · O1], so while bytes are sent the browser's own leave warning shows [E3 §7] (O11-Q7).
- **Emails.** None from O11. For a file that will not parse, the API sends M10 to the workspace admin [02 · N19; E3 §9].

## 10. Responsive behaviour

| Width | Form |
| --- | --- |
| Wide, 1600 and up | As desktop: an overlay keeps its size, and follows its trigger or edge (P156) |
| Desktop, 1280 and up | Docked at the bottom inline end, 440 wide, 20 from the edges; it opens expanded off E3 and collapsed on E3 (approved, P104) |
| Laptop, 1024 to 1279 | The same |
| Tablet, 768 to 1023 | The same; the toggle, Close and the row actions get 44-high hit areas on coarse pointers [02 · DS5] |
| Phone, under 768 | The full width less 16 on each side (`inset-x-4`), just above the bottom bar (`bottom-bottombar` with `mb-2`). It opens collapsed, so it never covers the page uninvited (inferred); expanded, it reaches up to the top bar and its body scrolls. Row actions take the full width under the status |

Test widths: 1920, 1440, 1280, 1024, 768 and 390 [MP 12].

## 11. Motion

Only 05 §8's presets (P42); no list stagger.

| What | When | Motion | Reduced motion |
| --- | --- | --- | --- |
| Panel | Opens, closes | The toast preset: slides in and out at `--dur-panel`, since it floats as a toast does (inferred) | Fade |
| Hide, show files | The toggle | The body goes or comes at once: 05 §8 has no reveal preset; the chevron swaps | The same |
| Progress | Bytes sent | The width follows at `--dur-panel` [E3 §11] | Jumps to each value |
| Rows, pills | Change | Appear, go and swap without motion | The same |
| Toasts | Show | Slide at `--dur-panel` | Fade |

## 12. Accessibility

- The panel is a `section` with `role="region"`, named by its `h2` "Uploads". It sits after `main` in the DOM, so the keyboard reaches it after the page and before the bottom bar (inferred). It never takes focus on its own, traps nothing and has no `aria-modal`.
- The toggle has `aria-expanded` and `aria-controls` naming the body; with focus inside the panel, Escape collapses it and focus stays on the toggle (proposed).
- Rows are a `ul` named "Files being uploaded". Each Progress is `role="progressbar"` with `aria-valuemin="0"`, `aria-valuemax="100"` and `aria-valuenow`, named "Upload progress, {name}"; during the server steps its `aria-valuetext` is the step [E3 §12].
- **One announcer.** One polite `role="status"` in O11's host announces each file's milestones once, on every page, E3 included, with E3's lines: "{name} uploaded. Checking it now."; "{name} loaded. Data health {score} of 100."; "{name} refused: already loaded on {date} at {time}."; "{name} failed: {line}" [E3 §12]. E3 uses this region rather than its own, so nothing is read twice (inferred). Percentages are never read. Opening announces "Uploads started. Follow them in Uploads." once (inferred).
- Stop, Retry and the links are named with the file's name, the visible label first: "Stop uploading KPI_NR_17Nov.xlsx". After a row goes, focus moves to the next row's action, or to the heading (`tabindex="-1"`) when none is left.
- Pills carry an icon and a word [MP 6.11]. `focus-visible:focus-ring` on every control; AA in both themes; the panel turns solid under reduced transparency or solid surfaces (P43). At 320 wide nothing scrolls sideways.

## 13. Acceptance criteria, tests and open questions

| # | Acceptance criterion | Test (Vitest unless marked Playwright) |
| --- | --- | --- |
| 1 | "Upload" on E3 opens O11 in its E3 form, with one row per file sent, in order | Playwright: "O11 opens when E3 starts an upload" |
| 2 | Moving to Home, Reports and E1 keeps O11 open, expanded, with the rows moving on; the upload is not restarted | Playwright: "O11 stays open across pages while files upload" |
| 3 | Each row shows its progress, then its step, then E3's final pill and line, with the right action | "O11 shows each file's progress and checks" |
| 4 | The summary counts files in progress, loaded, failed and refused, each count with its icon and word | "O11 sums up the upload" |
| 5 | The foot shows the P63 limits | "O11 shows the upload limits" |
| 6 | Stop cancels a file in transit; Retry resends with the same idempotency key; both change E3's rows too | "O11 stops and retries a file" |
| 7 | "Check data health" opens E4 and "Open file formats and mapping" opens J8, with O11 still open | Playwright: "O11 opens the page that fixes a file" |
| 8 | Close hides O11 and nothing stops; the next upload opens it again; a failure while hidden raises the alert toast | "O11 closes without stopping the uploads" |
| 9 | Each milestone is announced once, whether E3 is on screen or not, with no percentages | "O11 announces each milestone once" |
| 10 | O11 never takes focus on its own; it is a named region; the toggle reports `aria-expanded` | "O11 leaves focus with the page" |
| 11 | A modal dialog opened over a page covers O11, and the panel drops its blur meanwhile | Playwright: "O11 stays under dialogs" |
| 12 | 1920, 1440, 1280, 1024, 768 and 390 follow section 10; at 390 it opens collapsed above the bottom bar | Playwright: "O11 at the test widths" |
| 13 | No serious or critical axe violation in both themes, expanded and collapsed | Playwright: "O11 passes accessibility checks in both themes" |

**Approved by the user on 20 Nov 2026 (02b §5):**

- **O11-Q1 · P104** (E3-Q6): collapsed while E3 is on screen and expanded elsewhere; Close hides it until the next upload, and a file that fails meanwhile raises an alert toast with "Show uploads".
- **O11-Q2 · P104:** `DockedPanel`, a new kit part (section 5): a non-modal glass panel docked in a corner, with existing tokens only.

**Settled by ADR 0010 (20 Nov 2026):**

- **O11-Q3 · ADR 0010 (06 Q20):** (a); the store stays in `analyses`, the host is in the workspace layout, mounted from the feature's one public entry.
- **O11-Q4 · ADR 0010 (E3-Q2):** uploads are scanned before parsing by the same ClamAV as mail (Compose, under a profile); fail closed with the step `waiting_for_scan`; an infected file is deleted and audited and the row shows `infected`. Copy: a scanning row reads "Scanning the file"; an infected row reads "Not loaded. The file didn't pass the security scan."

**Settled in the group review (main thread, 20 Nov 2026):**

- O11's host is the workspace layout, as C1 §4.3 says.

**For a later step:**

- **O11-Q5 · Step 2.3, the kit gallery:** where the toast region sits when O11 holds the same corner. Recommendation: toasts stack above the panel.
- **O11-Q6 · Contract (step 2.5)**, with E3-Q5: the limits read, the step list, and whether a server step carries a percentage, as the board's "Checking columns · 64%" draws.
- **O11-Q7 · O1's spec:** whether a workspace switch warns in CellScribe's own words while bytes are sent, instead of the browser's leave warning.

**Built in batch 3.3** (26 Nov 2026):

- Lives in the workspace layout outside `template.tsx`, so it stays open across pages; its panel loads only while open.
- It slides in; it unmounts without an exit motion.
